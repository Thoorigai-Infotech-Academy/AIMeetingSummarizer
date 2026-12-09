export const SUPPORTED_AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".ogg", ".webm", ".flac"];
export const SUPPORTED_AUDIO_MIMES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
];
export const MAX_AUDIO_SIZE_MB = 250;

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, error: "No file selected." };
  }
  const nameLower = file.name.toLowerCase();
  const hasValidExt = SUPPORTED_AUDIO_EXTENSIONS.some((ext) => nameLower.endsWith(ext));
  const hasValidMime = !file.type || SUPPORTED_AUDIO_MIMES.includes(file.type);

  if (!hasValidExt && !hasValidMime) {
    return {
      valid: false,
      error: `Unsupported format. Please upload ${SUPPORTED_AUDIO_EXTENSIONS.join(", ")}.`,
    };
  }

  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > MAX_AUDIO_SIZE_MB) {
    return {
      valid: false,
      error: `File exceeds ${MAX_AUDIO_SIZE_MB}MB limit (${sizeMb.toFixed(1)}MB).`,
    };
  }

  return { valid: true, error: null };
}

export function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
