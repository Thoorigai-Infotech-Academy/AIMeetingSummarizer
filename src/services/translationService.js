import apiClient from "./apiClient";

export const translationService = {
  translateText({ text, sourceLanguage, targetLanguage, mode = "transcript" }) {
    return apiClient.post("/translation/translate", {
      text,
      source_language: sourceLanguage,
      target_language: targetLanguage,
      mode,
    });
  },
  translateMeeting(meetingId, targetLanguage) {
    return apiClient.post(`/translation/meetings/${meetingId}`, { target_language: targetLanguage });
  },
};
