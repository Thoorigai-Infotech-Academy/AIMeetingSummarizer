import apiClient from "./apiClient";

export const chatbotService = {
  ask({ question, meetingId = null, history = [] }) {
    return apiClient.post("/chatbot/ask", {
      question,
      meeting_id: meetingId,
      history,
    });
  },
  getHistory(meetingId = null) {
    return apiClient.get("/chatbot/history", { params: { meeting_id: meetingId } });
  },
  clearHistory(meetingId = null) {
    return apiClient.delete("/chatbot/history", { params: { meeting_id: meetingId } });
  },
};
