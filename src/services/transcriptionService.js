import apiClient from "./apiClient";

export const transcriptionService = {
  getTranscript(meetingId) {
    return apiClient.get(`/transcription/${meetingId}`);
  },
  startBatchTranscription(meetingId, language = "auto") {
    return apiClient.post(`/transcription/${meetingId}/transcribe`, { language });
  },
};
