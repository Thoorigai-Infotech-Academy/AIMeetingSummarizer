import json
import logging
import random
import time
from typing import Any, Dict, List, Literal, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError
from pydantic import BaseModel, Field
from app.config import settings

logger = logging.getLogger(__name__)


class ExtractedActionItem(BaseModel):
    task: str
    assignee: str = "Team"
    deadline: str = "Next Sync"
    priority: Literal["Low", "Medium", "High"] = "Medium"


class SummaryExtractionOutput(BaseModel):
    short_summary: str
    detailed_summary: str
    key_points: List[str] = Field(default_factory=list)
    action_items: List[ExtractedActionItem] = Field(default_factory=list)


class TranslationOutput(BaseModel):
    translated_summary: str
    translated_segments: List[str] = Field(default_factory=list)


class GeminiIntelligenceService:
    """
    Modules 06, 07, 08, 09:
    - AI Summarization (short, detailed, key points)
    - Smart Action Items extraction
    - Grounded Meeting Chatbot
    - Bidirectional Tamil <-> English Translation
    """

    def __init__(
        self,
        model_name: Optional[str] = None,
        fallback_model_name: Optional[str] = None,
        max_retries: int = 4,
        base_delay: float = 1.0,
        max_delay: float = 16.0,
        thinking_level: str = "MINIMAL",
    ):
        self._clients: Dict[str, genai.Client] = {}
        extra_keys = [
            k.strip()
            for k in str(getattr(settings, "GEMINI_API_KEYS", "") or "").split(",")
            if k.strip()
        ]
        all_keys: List[str] = []
        for k in [settings.GEMINI_API_KEY, *extra_keys]:
            if k and k.strip() and k.strip() not in all_keys:
                all_keys.append(k.strip())
        self._api_keys: List[str] = all_keys
        self._exhausted_keys: set[str] = set()

        raw_model = model_name or getattr(settings, "GEMINI_MODEL", "gemini-3.5-flash-lite")
        raw_fallback = fallback_model_name or getattr(
            settings, "GEMINI_FALLBACK_MODEL", "gemini-3.6-flash"
        )
        self._model_name = self._normalize_model(str(raw_model))
        self._fallback_model_name = (
            self._normalize_model(str(raw_fallback)) if raw_fallback else None
        )
        self._max_retries = max(1, max_retries)
        self._base_delay = base_delay
        self._max_delay = max_delay
        self._thinking_level = thinking_level

        logger.info(
            "Initialized GeminiIntelligenceService (primary=%s, fallback=%s, keys=%d)",
            self._model_name,
            self._fallback_model_name,
            len(self._api_keys),
        )

    @staticmethod
    def _normalize_model(model: str) -> str:
        name = model.strip()
        return name.removeprefix("models/")

    def _get_client_for_key(self, api_key: str) -> genai.Client:
        if api_key not in self._clients:
            retry_options = types.HttpRetryOptions(attempts=1)
            self._clients[api_key] = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(retry_options=retry_options),
            )
        return self._clients[api_key]

    @property
    def client(self) -> genai.Client:
        key = self._api_keys[0] if self._api_keys else settings.GEMINI_API_KEY
        return self._get_client_for_key(key)

    @staticmethod
    def _is_503_error(exc: BaseException) -> bool:
        if not isinstance(exc, APIError):
            return False
        code = getattr(exc, "code", None)
        status = str(getattr(exc, "status", "")).upper()
        return code == 503 or status == "UNAVAILABLE"

    @staticmethod
    def _is_429_error(exc: BaseException) -> bool:
        if not isinstance(exc, APIError):
            return False
        code = getattr(exc, "code", None)
        status = str(getattr(exc, "status", "")).upper()
        return code == 429 or status == "RESOURCE_EXHAUSTED"

    @staticmethod
    def _is_404_error(exc: BaseException) -> bool:
        if not isinstance(exc, APIError):
            return False
        code = getattr(exc, "code", None)
        status = str(getattr(exc, "status", "")).upper()
        return code == 404 or status == "NOT_FOUND"

    def _build_config(
        self,
        *,
        system_instruction: str,
        response_mime_type: Optional[str] = None,
        response_schema: Any = None,
        thinking_level: Optional[str] = None,
    ) -> types.GenerateContentConfig:
        config: Dict[str, Any] = {
            "system_instruction": system_instruction,
            "response_mime_type": response_mime_type,
            "response_schema": response_schema,
        }
        thinking_levels = getattr(types, "ThinkingLevel", None)
        if thinking_levels is not None:
            config["thinking_config"] = types.ThinkingConfig(
                thinking_level=getattr(
                    thinking_levels, thinking_level or self._thinking_level
                )
            )
        return types.GenerateContentConfig(
            **config,
        )

    def _generate_content_with_retry(
        self,
        contents: Any,
        config: types.GenerateContentConfig,
    ) -> types.GenerateContentResponse:
        models_to_try: List[str] = [self._model_name]
        if (
            self._fallback_model_name
            and self._fallback_model_name != self._model_name
        ):
            models_to_try.append(self._fallback_model_name)

        keys_to_try = [k for k in self._api_keys if k not in self._exhausted_keys]
        if not keys_to_try and self._api_keys:
            self._exhausted_keys.clear()
            keys_to_try = list(self._api_keys)
        if not keys_to_try:
            keys_to_try = [settings.GEMINI_API_KEY]

        last_error: Optional[Exception] = None

        for key_idx, api_key in enumerate(keys_to_try):
            active_client = self._get_client_for_key(api_key)
            key_hit_429 = False

            for model_idx, current_model in enumerate(models_to_try):
                for attempt in range(self._max_retries):
                    try:
                        return active_client.models.generate_content(
                            model=current_model,
                            contents=contents,
                            config=config,
                        )
                    except APIError as exc:
                        last_error = exc
                        if self._is_429_error(exc):
                            self._exhausted_keys.add(api_key)
                            key_hit_429 = True
                            logger.warning(
                                "Gemini 429 RESOURCE_EXHAUSTED on key #%d (model=%s).",
                                key_idx + 1,
                                current_model,
                            )
                            break

                        if self._is_404_error(exc):
                            logger.warning(
                                "Gemini 404 NOT_FOUND on model=%s; trying next fallback model if available.",
                                current_model,
                            )
                            break

                        if not self._is_503_error(exc):
                            raise

                        if attempt < self._max_retries - 1:
                            delay = min(
                                self._base_delay * (2**attempt) + random.uniform(0.1, 0.75),
                                self._max_delay,
                            )
                            logger.warning(
                                "Gemini 503 UNAVAILABLE on model=%s (attempt %d/%d). Retrying in %.2fs...",
                                current_model,
                                attempt + 1,
                                self._max_retries,
                                delay,
                            )
                            time.sleep(delay)
                        else:
                            logger.warning(
                                "Exhausted %d retries with 503 on model=%s.",
                                self._max_retries,
                                current_model,
                            )

                if key_hit_429:
                    break

                if model_idx < len(models_to_try) - 1:
                    logger.info(
                        "Switching from %s to fallback model %s.",
                        current_model,
                        models_to_try[model_idx + 1],
                    )

        if last_error is not None:
            raise last_error
        raise RuntimeError("Gemini generation failed without a response.")

    def _format_transcript(self, segments: List[Dict[str, Any]]) -> str:
        lines: List[str] = []
        for s in segments:
            text = str(s.get("text", "")).strip()
            if not text:
                continue
            speaker = s.get("speaker_name") or s.get("speaker_label") or "Speaker"
            start = s.get("start_time", s.get("start", 0.0))
            end = s.get("end_time", s.get("end", 0.0))
            lines.append(f"[{start}s - {end}s] {speaker}: {text}")
        return "\n".join(lines)

    def summarize_and_extract(
        self, segments: List[Dict[str, Any]], title: str = "Meeting"
    ) -> Dict[str, Any]:
        transcript_text = self._format_transcript(segments)
        if not transcript_text.strip():
            return {
                "short_summary": "No speech content detected in this recording.",
                "detailed_summary": "The audio recording did not contain transcribable speech.",
                "key_points": [],
                "action_items": [],
            }

        system_instruction = (
            "You are MeetMind AI, an executive meeting analyst fluent in English and Tamil. "
            "Extract accurate facts strictly grounded in the provided transcript. "
            "Do not invent tasks, assignees, or deadlines that are not supported by the transcript."
        )

        prompt = (
            f"Analyze the diarized transcript for the meeting titled '{title}'.\n"
            "Produce a concise executive short_summary, a comprehensive detailed_summary, "
            "key_points, and action_items.\n\n"
            f"<transcript>\n{transcript_text}\n</transcript>"
        )

        response = self._generate_content_with_retry(
            contents=prompt,
            config=self._build_config(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=SummaryExtractionOutput,
                thinking_level="LOW",
            ),
        )

        try:
            if getattr(response, "parsed", None) is not None:
                return response.parsed.model_dump()
            if response.text:
                return SummaryExtractionOutput.model_validate_json(response.text).model_dump()
        except Exception as exc:
            logger.error("Failed to parse Gemini summary JSON: %s", exc)

        raw_text = response.text or ""
        return {
            "short_summary": raw_text[:400],
            "detailed_summary": raw_text,
            "key_points": ["Review full transcript for details."] if raw_text else [],
            "action_items": [],
        }

    def chat_with_meeting(
        self,
        question: str,
        segments: List[Dict[str, Any]],
        summary: str,
        history: List[Dict[str, str]],
    ) -> str:
        transcript_text = self._format_transcript(segments)
        recent_turns = [
            f"{m.get('role', 'user').upper()}: {m.get('content', '')}"
            for m in history[-6:]
            if m.get("content")
        ]
        conversation_context = "\n".join(recent_turns)

        system_instruction = (
            "You are MeetMind AI Assistant. Answer strictly using the provided meeting summary "
            "and timestamped transcript. Cite speaker names and timestamps (for example, [42.5s]) "
            "when referencing facts. If the answer is not in the meeting context, say so clearly. "
            "Respond in the same language as the user's question (English or Tamil)."
        )

        prompt = (
            f"<meeting_summary>\n{summary}\n</meeting_summary>\n\n"
            f"<transcript>\n{transcript_text}\n</transcript>\n\n"
            f"<recent_history>\n{conversation_context}\n</recent_history>\n\n"
            f"<user_question>\n{question}\n</user_question>"
        )

        response = self._generate_content_with_retry(
            contents=prompt,
            config=self._build_config(
                system_instruction=system_instruction,
                thinking_level="MINIMAL",
            ),
        )
        return (
            response.text or "I could not generate a response from the meeting context."
        ).strip()

    def translate_meeting(
        self, summary: str, segments: List[Dict[str, Any]], target_language: str
    ) -> Dict[str, Any]:
        lang_name = "Tamil" if target_language.lower() in {"ta", "tamil"} else "English"
        source_segments = [str(s.get("text", "")) for s in segments]

        if not summary.strip() and not any(t.strip() for t in source_segments):
            return {
                "translated_summary": "",
                "translated_segments": source_segments,
            }

        system_instruction = (
            f"You are a precise translator producing natural {lang_name}. "
            "Preserve technical terms, product names, and speaker intent. "
            "Return translated_segments with the exact same count and order as input segments."
        )

        payload = {
            "summary": summary,
            "segments": source_segments,
        }

        response = self._generate_content_with_retry(
            contents=json.dumps(payload, ensure_ascii=False),
            config=self._build_config(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=TranslationOutput,
                thinking_level="MINIMAL",
            ),
        )

        try:
            if getattr(response, "parsed", None) is not None:
                parsed = response.parsed.model_dump()
            elif response.text:
                parsed = TranslationOutput.model_validate_json(response.text).model_dump()
            else:
                raise ValueError("Empty translation response")

            if len(parsed.get("translated_segments", [])) != len(source_segments):
                logger.warning(
                    "Translation segment count mismatch (%d vs %d); padding/aligning.",
                    len(parsed.get("translated_segments", [])),
                    len(source_segments),
                )
                aligned = list(parsed.get("translated_segments", []))[: len(source_segments)]
                while len(aligned) < len(source_segments):
                    aligned.append(source_segments[len(aligned)])
                parsed["translated_segments"] = aligned

            return parsed
        except Exception as exc:
            logger.error("Failed to parse Gemini translation JSON: %s", exc)
            return {
                "translated_summary": summary,
                "translated_segments": source_segments,
            }


gemini_service = GeminiIntelligenceService()