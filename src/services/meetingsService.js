import apiClient from "./apiClient";

export const meetingsService = {
  list(params = {}) {
    return apiClient.get("/meetings", { params });
  },
  getById(id) {
    return apiClient.get(`/meetings/${id}`);
  },
  create(payload) {
    return apiClient.post("/meetings", payload);
  },
  update(id, payload) {
    return apiClient.patch(`/meetings/${id}`, payload);
  },
  remove(id) {
    return apiClient.delete(`/meetings/${id}`);
  },
};
