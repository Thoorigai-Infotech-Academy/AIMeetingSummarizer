
import os
from pathlib import Path

import numpy as np
import librosa
import noisereduce as nr
import soundfile as sf

from scipy.signal import butter, sosfiltfilt


class AudioEnhancementService:

    def __init__(
        self,
        sample_rate=16000,
        highpass_hz=80.0,
        target_rms_db=-20.0,
        peak_ceiling=0.92,
        prop_decrease=0.75
    ):
        self.sample_rate = sample_rate
        self.highpass_hz = highpass_hz
        self.target_rms_db = target_rms_db
        self.peak_ceiling = peak_ceiling
        self.prop_decrease = prop_decrease

    def preprocess_audio(
        self,
        input_path,
        output_path,
        apply_denoise=True
    ):

        input_path = Path(input_path)
        output_path = Path(output_path)

        if not input_path.is_file():
            raise FileNotFoundError(
                f"Input audio not found: {input_path}"
            )

        # 1. Load audio
        print("[1] Loading audio...")

        audio, sr = librosa.load(
            str(input_path),
            sr=self.sample_rate,
            mono=True
        )

        if audio.size == 0:
            raise ValueError("Audio file is empty.")

        audio = np.nan_to_num(audio).astype(np.float32)

        # 2. Reduce background noise
        if apply_denoise:
            print("[2] Reducing background noise...")

            audio = nr.reduce_noise(
                y=audio,
                sr=self.sample_rate,
                prop_decrease=self.prop_decrease
            )

        # 3. High-pass filter
        print("[3] Applying high-pass filter...")

        if len(audio) > 100:
            sos = butter(
                4,
                self.highpass_hz,
                btype="highpass",
                fs=self.sample_rate,
                output="sos"
            )

            audio = sosfiltfilt(sos, audio)

        # 4. Normalize volume
        print("[4] Normalizing audio...")

        rms = np.sqrt(np.mean(audio ** 2))

        if rms > 1e-8:
            target_rms = 10 ** (
                self.target_rms_db / 20
            )

            audio = audio * (target_rms / rms)

        # 5. Prevent clipping
        print("[5] Preventing clipping...")

        peak = np.max(np.abs(audio))

        if peak > self.peak_ceiling:
            audio = audio * (
                self.peak_ceiling / peak
            )

        audio = np.clip(audio, -1.0, 1.0)
        audio = audio.astype(np.float32)

        # 6. Create output folder
        print("[6] Saving enhanced audio...")

        output_path.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        # 7. Save enhanced WAV file
        sf.write(
            str(output_path),
            audio,
            self.sample_rate,
            format="WAV",
            subtype="PCM_16"
        )

        print("Audio enhancement completed!")

        return {
            "status": "success",
            "input_file": str(input_path),
            "output_file": str(output_path),
            "sample_rate": self.sample_rate,
            "duration_seconds": round(
                len(audio) / self.sample_rate, 2
            )
        }
