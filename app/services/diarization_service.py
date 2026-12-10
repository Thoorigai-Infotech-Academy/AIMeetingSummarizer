from threading import Lock
from typing import Any, Dict, List, Optional

from app.config import settings


class SpeakerDiarizationService:
    def __init__(self) -> None:
        self._pipeline: Optional[Any] = None
        self._pipeline_lock = Lock()

    def _get_pipeline(self) -> Optional[Any]:
        if not settings.ENABLE_DIARIZATION or not settings.HF_TOKEN:
            return None
        if self._pipeline is None:
            with self._pipeline_lock:
                if self._pipeline is None:
                    from pyannote.audio import Pipeline

                    self._pipeline = Pipeline.from_pretrained(
                        "pyannote/speaker-diarization-3.1",
                        use_auth_token=settings.HF_TOKEN,
                    )
        return self._pipeline

    def diarize_and_align(
        self, audio_path: str, segments: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        pipeline = self._get_pipeline()
        if pipeline is None:
            return [
                {**segment, "speaker_label": segment.get("speaker_label", "Speaker 1")}
                for segment in segments
            ]

        annotation = pipeline(audio_path)
        turns = [
            (float(turn.start), float(turn.end), str(speaker))
            for turn, _, speaker in annotation.itertracks(yield_label=True)
        ]
        aligned: List[Dict[str, Any]] = []
        for segment in segments:
            start = float(segment.get("start_time", 0.0))
            end = float(segment.get("end_time", start))
            overlaps = [
                (max(0.0, min(end, turn_end) - max(start, turn_start)), speaker)
                for turn_start, turn_end, speaker in turns
            ]
            speaker = max(overlaps, default=(0.0, "Speaker 1"))[1]
            aligned.append({**segment, "speaker_label": speaker})
        return aligned


diarization_service = SpeakerDiarizationService()