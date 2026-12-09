import apiClient from "./apiClient";

export const knowledgeBaseService = {
  search({ query = "", filter = "all" }) {
    return apiClient.get("/knowledge-base/search", { params: { q: query, filter } });
  },
  getRelated(meetingId) {
    return apiClient.get(`/knowledge-base/related/${meetingId}`);
  },
};
