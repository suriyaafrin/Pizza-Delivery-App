import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({ baseURL: API_URL });

// Attach whichever token is present (user or admin) based on the stored key.
api.interceptors.request.use((config) => {
  const userToken = localStorage.getItem("userToken");
  const adminToken = localStorage.getItem("adminToken");

  // Requests to /admin/* use the admin token; everything else uses the user token.
  if (config.url?.includes("/admin") && adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  } else if (userToken) {
    config.headers.Authorization = `Bearer ${userToken}`;
  }
  return config;
});

// If an admin-only inventory/order-management call is made, prefer the admin token
api.interceptors.request.use((config) => {
  const adminToken = localStorage.getItem("adminToken");
  const isAdminPanelCall =
    config.url?.startsWith("/inventory") || (config.method !== "get" && config.url?.startsWith("/orders"));
  if (isAdminPanelCall && adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  return config;
});

export default api;
