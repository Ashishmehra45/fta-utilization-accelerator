import axios from "axios";

const getBaseURL = () => {
  if (typeof window !== "undefined") {
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    return isLocal
      ? "http://localhost:5000/api"
      : "https://mptradeportal.org/api";
  }
  return "https://mptradeportal.org/api";
};

export const API_BASE = getBaseURL();

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
});

// Har request ke sath Cohort token automatically attach hoga
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("cohort_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export default api;