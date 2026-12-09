from pathlib import Path
from typing import Any


SUPPORTED_AUDIO_EXTENSIONS = frozenset(
    {
        ".aac",
        ".ac3",
        ".aif",
        ".aiff",
        ".amr",
        ".ape",
        ".au",
        ".flac",
        ".m4a",
        ".mka",
        ".mp3",
        ".mp4",
        ".mpeg",
        ".mpg",
        ".oga",
        ".ogg",
        ".opus",
        ".ra",
        ".wav",
        ".wma",
        ".wv",
        ".webm",
    }
)


class WhisperService:
    def __init__(
        self,
        model_size: str = "base",
        device: str = "cpu",
        compute_type: str = "int8",
    ) -> None:
        self._model_size = model_size
        self._device = device
        self._compute_type = compute_type
        self._model: Any | None = None

    def _get_model(self) -> Any:
        if self._model is None:
            try:
                from faster_whisper import WhisperModel
            except ImportError as exc:
                raise RuntimeError(
                    "faster-whisper is required. Install project dependencies with "
                    "`python -m pip install -r requirements.txt`."
                ) from exc

            self._model = WhisperModel(
                self._model_size,
                device=self._device,
                compute_type=self._compute_type,
            )
        return self._model

    def transcribe_file(
        self,
        audio_file: str | Path,
        language: str = "auto",
        task: str = "transcribe",
    ) -> dict[str, Any]:
        path = Path(audio_file)
        if not path.is_file():
            raise FileNotFoundError(f"Audio file not found: {path}")

        segments, info = self._get_model().transcribe(
            str(path),
            language=None if language == "auto" else language,
            task=task,
        )
        transcript_segments = [
            {
                "start_time": segment.start,
                "end_time": segment.end,
                "text": segment.text,
            }
            for segment in segments
        ]

        return {
            "detected_language": info.language,
            "language_probability": info.language_probability,
            "segments": transcript_segments,
        }

    def transcribe_chunk(self, audio_file: str | Path, language: str = "auto") -> str:
        result = self.transcribe_file(audio_file, language=language)
        return "".join(segment["text"] for segment in result["segments"]).strip()

    @staticmethod
    def is_audio_file(audio_file: str | Path) -> bool:
        path = Path(audio_file)
        if not path.is_file():
            return False

        try:
            import av

            with av.open(str(path)) as container:
                return any(stream.type == "audio" for stream in container.streams)
        except Exception:
            return False


whisper_service = WhisperService()
