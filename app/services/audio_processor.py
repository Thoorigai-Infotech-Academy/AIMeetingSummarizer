from pathlib import Path
from typing import Any, Dict

import librosa
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt

try:
    import noisereduce as nr
except ImportError:
    nr = None


class AudioEnhancementService:
    def __init__(
        self,
        sample_rate: int = 16000,
        highpass_hz: float = 80.0,
        target_rms_db: float = -20.0,
        peak_ceiling: float = 0.92,
        prop_decrease: float = 0.75,
    ) -> None:
        self.sample_rate = sample_rate
        self.highpass_hz = highpass_hz
        self.target_rms_db = target_rms_db
        self.peak_ceiling = peak_ceiling
        self.prop_decrease = prop_decrease

    def preprocess_audio(
        self,
        input_path: str,
        output_path: str,
        apply_denoise: bool = True,
        normalize_rms: bool = True,
        target_sample_rate: int | None = None,
    ) -> Dict[str, Any]:
        in_path = Path(input_path)
        out_path = Path(output_path)
        if not in_path.is_file():
            raise FileNotFoundError(f"Input audio not found: {in_path}")

        sr_target = int(target_sample_rate or self.sample_rate)
        audio, sample_rate = librosa.load(str(in_path), sr=sr_target, mono=True)
        if audio.size == 0:
            raise ValueError("The uploaded audio contains no readable samples.")

        audio = np.nan_to_num(audio).astype(np.float32)

        # 1. Spectral noise reduction (falls back to pre-emphasis if noisereduce is unavailable)
        if apply_denoise:
            if nr is not None:
                audio = nr.reduce_noise(
                    y=audio,
                    sr=sample_rate,
                    prop_decrease=self.prop_decrease,
                )
            else:
                audio = librosa.effects.preemphasis(audio)

        # 2. High-pass filter to remove low-frequency rumble
        if len(audio) > 100 and sample_rate > self.highpass_hz * 2:
            sos = butter(
                4,
                self.highpass_hz,
                btype="highpass",
                fs=sample_rate,
                output="sos",
            )
            audio = sosfiltfilt(sos, audio)

        # 3. RMS loudness normalization
        if normalize_rms:
            rms = float(np.sqrt(np.mean(audio ** 2)))
            if rms > 1e-8:
                target_rms = 10 ** (self.target_rms_db / 20.0)
                audio = audio * (target_rms / rms)

        # 4. Peak ceiling protection
        peak = float(np.max(np.abs(audio)))
        if peak > self.peak_ceiling:
            audio = audio * (self.peak_ceiling / peak)

        audio = np.clip(audio, -1.0, 1.0).astype(np.float32)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        sf.write(str(out_path), audio, sample_rate, format="WAV", subtype="PCM_16")

        return {
            "status": "Noise reduced and RMS normalized" if apply_denoise else "Audio normalized",
            "enhanced_path": str(out_path),
            "duration_seconds": round(float(len(audio) / sample_rate), 2),
            "sample_rate": sample_rate,
        }
