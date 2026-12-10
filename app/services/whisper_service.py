from threading import Lock
from typing import Any, Dict, Optional

from faster_whisper import WhisperModel

from app.config import settings


class WhisperTranscriptionService:
    def __init__(self) -> None:
        self._model: Optional[WhisperModel] = None
        self._model_lock = Lock()

    def _get_model(self) -> WhisperModel:
        if self._model is None:
            with self._model_lock:
                if self._model is None:
                    self._model = WhisperModel(
                        settings.WHISPER_MODEL_SIZE,
                        device=settings.WHISPER_DEVICE,
                        compute_type=settings.WHISPER_COMPUTE_TYPE,
                    )
        return self._model

    def transcribe_file(
        self, audio_path: str, language: str = "auto"
    ) -> Dict[str, Any]:
        requested_language = None if language.lower() == "auto" else language
        segments, info = self._get_model().transcribe(
            audio_path,
            language=requested_language,
            vad_filter=True,
        )
        return {
            "detected_language": info.language,
            "segments": [
                {
                    "start_time": float(segment.start),
                    "end_time": float(segment.end),
                    "text": segment.text.strip(),
                }
                for segment in segments
            ],
        }

    def transcribe_chunk(self, audio_path: str, language: str = "auto") -> str:
        result = self.transcribe_file(audio_path, language=language)
        return " ".join(segment["text"] for segment in result["segments"])


whisper_service = WhisperTranscriptionService()