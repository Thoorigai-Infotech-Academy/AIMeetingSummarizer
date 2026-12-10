import apiClient from "./apiClient";

export const audioEnhancementService = {
  enhanceAudio(file, options = {}, onUploadProgress) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("noise_reduction", String(options.noiseReduction ?? true));
    formData.append("normalize_rms", String(options.normalizeRms ?? true));
    formData.append("target_sample_rate", String(options.sampleRate ?? 16000));

    return apiClient.post("/audio/enhance", formData, {
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          onUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });
  },
};
