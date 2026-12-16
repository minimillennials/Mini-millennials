import axios from "axios";

// Uploaded photos are saved as backend paths (/api/media/<id>); other URLs are used as they are.
export const mediaUrl = (url) =>
  url?.startsWith("/api/") ? `${process.env.REACT_APP_BACKEND_URL}${url}` : url;

export const api = axios.create({
  baseURL: `${process.env.REACT_APP_BACKEND_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ls_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
