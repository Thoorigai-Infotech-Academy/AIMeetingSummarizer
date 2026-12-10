import apiClient from "./apiClient";

export const summaryService = {
  getSummary(meetingId) {
    return apiClient.get(`/summaries/${meetingId}`);
  },
  generateSummary(meetingId, options = {}) {
    return apiClient.post(`/summaries/${meetingId}/generate`, options);
  },
};
