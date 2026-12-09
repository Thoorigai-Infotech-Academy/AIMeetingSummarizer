import apiClient from "./apiClient";

export const audioService = {
  uploadAudio(file, metadata = {}, onUploadProgress) {
    const formData = new FormData();
    formData.append("file", file);
    Object.entries(metadata).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });
    return apiClient.post("/audio/upload", formData, {
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(percent);
        }
      },
    });
  },
  saveRecording(blob, title = "Live Recording", onUploadProgress) {
    const extension = blob.type.includes("ogg") ? "ogg" : "webm";
    const file = new File([blob], `recording-${Date.now()}.${extension}`, {
      type: blob.type || "audio/webm",
    });
    return this.uploadAudio(file, { title, source: "recorder" }, onUploadProgress);
  },
};
