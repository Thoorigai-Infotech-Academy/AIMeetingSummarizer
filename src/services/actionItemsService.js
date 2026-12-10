import apiClient from "./apiClient";

export const actionItemsService = {
  list(params = {}) {
    return apiClient.get("/action-items", { params });
  },
  create(payload) {
    return apiClient.post("/action-items", payload);
  },
  update(id, payload) {
    return apiClient.patch(`/action-items/${id}`, payload);
  },
  remove(id) {
    return apiClient.delete(`/action-items/${id}`);
  },
};
