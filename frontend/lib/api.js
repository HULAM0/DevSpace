import axios from "axios";

// One Axios instance for the whole app. The backend URL comes from .env.local
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
});

// "Remember me" ON  -> token in localStorage (stays after closing the browser)
// "Remember me" OFF -> token in sessionStorage (cleared when the tab closes)
export const TOKEN_KEY = "devspace_token";
export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}
export function setToken(token, remember = true) {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token is invalid/expired, log out and go to the login page
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const onAuthPage = typeof window !== "undefined" && ["/login", "/register"].includes(window.location.pathname);
    if (error.response?.status === 401 && !onAuthPage && typeof window !== "undefined") {
      clearToken();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Turns an Axios error into a readable message for the UI
export function errorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ERR_NETWORK") return "Cannot reach the server. Is the backend running on port 5000?";
  return error.message || "Something went wrong";
}

export default api;
