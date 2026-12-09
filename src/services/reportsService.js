import apiClient from "./apiClient";

export const reportsService = {
  generateReport({ meetingId, format = "pdf", sections = {} }) {
    return apiClient.post(
      "/reports/generate",
      { meeting_id: meetingId, format, sections },
      { responseType: "blob" }
    );
  },
  getPreview(meetingId) {
    return apiClient.get(`/reports/${meetingId}/preview`);
  },
};
