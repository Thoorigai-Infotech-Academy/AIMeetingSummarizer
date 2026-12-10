import argparse
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from faster_whisper import WhisperModel


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(
        description="Enhance an audio file and transcribe it with Faster-Whisper."
    )
    parser.add_argument(
        "audio",
        nargs="?",
        type=Path,
        default=PROJECT_ROOT / "input" / "sample.mp3",
        help="Audio file to transcribe (default: input/sample.mp3).",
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

    print(f"\n[1] Loading Faster-Whisper model: {args.model}...")
    model = WhisperModel(args.model, device="cpu", compute_type="int8")

    print("\n[2] Transcribing audio...")
    segments, info = model.transcribe(str(input_audio), beam_size=5)
    text = " ".join(segment.text.strip() for segment in segments)
    transcript_path.write_text(text, encoding="utf-8")

    print("\n========== TRANSCRIPTION ==========")
    print(text)
    print("\nDetected language:", info.language)
    print("Saved transcription:", transcript_path)


if __name__ == "__main__":
    main()
