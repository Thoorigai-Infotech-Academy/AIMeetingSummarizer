import apiClient from "./apiClient";

export const calendarService = {
  listEvents(params = {}) {
    return apiClient.get("/calendar/events", { params });
  },
  createEvent(payload) {
    return apiClient.post("/calendar/events", payload);
  },
  deleteEvent(eventId) {
    return apiClient.delete(`/calendar/events/${eventId}`);
  },
};
