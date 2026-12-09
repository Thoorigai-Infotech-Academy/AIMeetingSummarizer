import argparse
import sys
from pathlib import Path

import librosa
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from faster_whisper import WhisperModel


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(
        description="Transcribe an audio file with Faster-Whisper using librosa."
    )
    default_candidates = (
        PROJECT_ROOT / "input" / "sample.mp3",
        PROJECT_ROOT / "audio_enhancement" / "input" / "sample.mp3",
        PROJECT_ROOT / "Whisper_audio" / "input" / "sample.mp3",
    )
    default_audio = next(
        (candidate for candidate in default_candidates if candidate.is_file()),
        default_candidates[0],
    )
    parser.add_argument(
        "audio",
        nargs="?",
        type=Path,
        default=default_audio,
        help="Audio file to transcribe (default: the first available sample.mp3).",
    )
    parser.add_argument(
        "--model",
        default="base",
        help="Faster-Whisper model size or model name (default: base).",
    )
    args = parser.parse_args()

    input_audio = args.audio
    if not input_audio.is_file():
        parser.error(f"Audio file not found: {input_audio}")

    output_dir = PROJECT_ROOT / "output"
    output_dir.mkdir(parents=True, exist_ok=True)
    transcript_path = output_dir / f"{input_audio.stem}_transcription.txt"

    print(f"\n[1] Loading audio with librosa: {input_audio}...")
    audio, _ = librosa.load(str(input_audio), sr=16000, mono=True)
    audio = np.nan_to_num(audio).astype(np.float32)

    print(f"\n[2] Loading Faster-Whisper model: {args.model}...")
    model = WhisperModel(args.model, device="cpu", compute_type="int8")

    print("\n[3] Transcribing audio...")
    segments, info = model.transcribe(audio, beam_size=5)
    text = " ".join(segment.text.strip() for segment in segments)
    transcript_path.write_text(text, encoding="utf-8")

    print("\n========== TRANSCRIPTION ==========")
    print(text)
    print("\nDetected language:", info.language)
    print("Saved transcription:", transcript_path)


if __name__ == "__main__":
    main()