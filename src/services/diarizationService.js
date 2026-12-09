import apiClient from "./apiClient";

export const diarizationService = {
  getSpeakers(meetingId) {
    return apiClient.get(`/diarization/${meetingId}`);
  },
  runDiarization(meetingId, numSpeakers = null) {
    return apiClient.post(`/diarization/${meetingId}/run`, { num_speakers: numSpeakers });
  },
  renameSpeaker(meetingId, speakerId, customName) {
    return apiClient.patch(`/diarization/${meetingId}/speakers/${speakerId}`, { name: customName });
  },
};
