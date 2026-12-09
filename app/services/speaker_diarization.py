from __future__ import annotations

import logging
import os
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Literal, Optional

logger = logging.getLogger(__name__)


@dataclass
class SpeakerTurn:
    speaker: str
    start: float
    end: float
    duration: float

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class AdvancedDiarizationService:
    """PyAnnote speaker diarization wrapper for meeting audio."""

    def __init__(
        self,
        hf_token: str,
        model_id: str = "pyannote/speaker-diarization-community-1",
        device: Optional[str] = None,
        merge_gap_threshold: float = 0.5,
        min_turn_duration: float = 0.25,
    ) -> None:
        if not hf_token:
            raise ValueError("Hugging Face access token is required to load PyAnnote pipelines.")

        self.hf_token = hf_token
        self.model_id = model_id
        self.merge_gap_threshold = merge_gap_threshold
        self.min_turn_duration = min_turn_duration
        self.device = self._resolve_device(device)
        self._pipeline: Optional[Any] = None

    @staticmethod
    def _resolve_device(device: Optional[str]) -> Any:
        import torch

        if device:
            return torch.device(device)
        if torch.cuda.is_available():
            return torch.device("cuda")
        if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            return torch.device("mps")
        return torch.device("cpu")

    def load_pipeline(self) -> Any:
        """Lazily load and move the PyAnnote pipeline to the target device."""
        if self._pipeline is None:
            from pyannote.audio import Pipeline

            logger.info("Loading PyAnnote pipeline '%s' on %s...", self.model_id, self.device)
            pipeline = Pipeline.from_pretrained(self.model_id, token=self.hf_token)
            pipeline.to(self.device)
            self._pipeline = pipeline
        return self._pipeline

    def diarize(
        self,
        audio_path: str | Path,
        *,
        num_speakers: Optional[int] = None,
        min_speakers: Optional[int] = None,
        max_speakers: Optional[int] = None,
        mode: Literal["exclusive", "all"] = "exclusive",
        merge_turns: bool = True,
    ) -> list[SpeakerTurn]:
        """Diarize an audio file and return sorted speaker turns."""
        path = Path(audio_path)
        if not path.exists():
            raise FileNotFoundError(f"Audio file not found: {path}")

        params: dict[str, Any] = {}
        if num_speakers is not None:
            params["num_speakers"] = num_speakers
        else:
            if min_speakers is not None:
                params["min_speakers"] = min_speakers
            if max_speakers is not None:
                params["max_speakers"] = max_speakers

        output = self.load_pipeline()(str(path), **params)
        raw_turns = self._extract_raw_turns(output, mode=mode)
        turns = [
            SpeakerTurn(
                speaker=speaker,
                start=round(start, 3),
                end=round(end, 3),
                duration=round(max(0.0, end - start), 3),
            )
            for start, end, speaker in raw_turns
            if end - start >= self.min_turn_duration
        ]
        turns.sort(key=lambda turn: (turn.start, turn.end))

        if merge_turns and turns:
            turns = self._merge_consecutive_turns(turns)
        return turns

    @staticmethod
    def _annotation_turns(annotation: Any) -> list[tuple[float, float, str]]:
        if not hasattr(annotation, "itertracks"):
            raise TypeError(f"Unsupported PyAnnote annotation type: {type(annotation)!r}")
        return [
            (float(turn.start), float(turn.end), str(speaker))
            for turn, _, speaker in annotation.itertracks(yield_label=True)
        ]

    @classmethod
    def _extract_raw_turns(
        cls,
        output: Any,
        mode: Literal["exclusive", "all"] = "exclusive",
    ) -> list[tuple[float, float, str]]:
        """Extract diarization turns from PyAnnote 3.x and 4.x outputs."""
        if mode == "exclusive" and hasattr(output, "exclusive_speaker_diarization"):
            return cls._annotation_turns(output.exclusive_speaker_diarization)
        if hasattr(output, "speaker_diarization"):
            return cls._annotation_turns(output.speaker_diarization)
        return cls._annotation_turns(output)

    def _merge_consecutive_turns(self, turns: list[SpeakerTurn]) -> list[SpeakerTurn]:
        merged = [turns[0]]
        for current in turns[1:]:
            previous = merged[-1]
            gap = current.start - previous.end
            if current.speaker == previous.speaker and gap <= self.merge_gap_threshold:
                end = max(previous.end, current.end)
                merged[-1] = SpeakerTurn(
                    speaker=previous.speaker,
                    start=previous.start,
                    end=round(end, 3),
                    duration=round(end - previous.start, 3),
                )
            else:
                merged.append(current)
        return merged

    @staticmethod
    def assign_speakers_to_transcript(
        transcript_segments: list[dict[str, Any]],
        speaker_turns: list[SpeakerTurn],
        default_speaker: str = "UNKNOWN",
    ) -> list[dict[str, Any]]:
        """Assign each transcript segment to the speaker with the most overlap."""
        enriched = []
        for segment in transcript_segments:
            start = float(segment["start"])
            end = float(segment["end"])
            speaker = default_speaker
            best_overlap = 0.0
            for turn in speaker_turns:
                overlap = max(0.0, min(end, turn.end) - max(start, turn.start))
                if overlap > best_overlap:
                    best_overlap = overlap
                    speaker = turn.speaker
            enriched.append(
                {
                    **segment,
                    "speaker": speaker,
                    "speaker_overlap_sec": round(best_overlap, 3),
                }
            )
        return enriched


def main() -> None:
    from dotenv import load_dotenv

    load_dotenv()
    audio_path = sys.argv[1] if len(sys.argv) > 1 else None
    hf_token = os.getenv("HF_TOKEN")
    if not audio_path:
        raise SystemExit("Please provide an audio file.")
    if not hf_token:
        raise SystemExit("HF_TOKEN not found in the environment.")

    service = AdvancedDiarizationService(hf_token=hf_token)
    turns = service.diarize(audio_path)
    if not turns:
        print("No speaker turns detected.")
        return
    for turn in turns:
        print(f"{turn.speaker}: {turn.start}s - {turn.end}s (Duration: {turn.duration}s)")


if __name__ == "__main__":
    main()
