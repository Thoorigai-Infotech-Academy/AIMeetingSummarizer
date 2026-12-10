import apiClient from "./apiClient";

export const analyticsService = {
  getOverview(range = "30d") {
    return apiClient.get("/analytics/overview", { params: { range } });
  },
  getSpeakerStats(range = "30d") {
    return apiClient.get("/analytics/speakers", { params: { range } });
  },
};
