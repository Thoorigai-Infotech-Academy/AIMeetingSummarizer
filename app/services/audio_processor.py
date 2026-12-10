from typing import Any, Dict

import librosa
import numpy as np
import soundfile as sf


class AudioEnhancementService:
    def preprocess_audio(
        self,
        input_path: str,
        output_path: str,
        apply_denoise: bool = True,
    ) -> Dict[str, Any]:
        audio, sample_rate = librosa.load(input_path, sr=16000, mono=True)
        if audio.size == 0:
            raise ValueError("The uploaded audio contains no readable samples.")

        if apply_denoise:
            audio = librosa.effects.preemphasis(audio)

        peak = float(np.max(np.abs(audio)))
        if peak > 0:
            audio = audio * (0.95 / peak)

        sf.write(output_path, audio, sample_rate, subtype="PCM_16")
        return {
            "enhanced_path": output_path,
            "duration_seconds": float(len(audio) / sample_rate),
            "sample_rate": sample_rate,
        }