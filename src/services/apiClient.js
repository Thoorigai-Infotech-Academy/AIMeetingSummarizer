import axios from "axios";

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export function getBackendOrigin() {
  return API_BASE_URL.replace(/\/api\/v1$/, "");
}

export function resolveBackendUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${getBackendOrigin()}${url.startsWith("/") ? "" : "/"}${url}`;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("meetmind_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      localStorage.removeItem("meetmind_token");
    }
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      "Unable to communicate with MeetMind AI backend.";
    return Promise.reject(new Error(message));
  }
);

export function getWsBaseUrl() {
  const configured = import.meta.env.VITE_WS_BASE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  return API_BASE_URL.replace(/^http/i, "ws").replace(/\/api\/v1$/, "/ws");
}

export default apiClient;
