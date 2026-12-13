import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.DEV ? import.meta.env.VITE_API_URL || "/api" : "/api",
  timeout: 115_000,
  withCredentials: true,
});

export default api;

export const apiUrl = (path) => api.getUri({ url: path });
