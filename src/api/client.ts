import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL: string = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
export const TOKEN_KEY = "futureca-token";

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Attach the bearer token to every request.
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401 (expired / invalid token) clear the session and notify the app.
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent("futureca:unauthorized"));
    }
    return Promise.reject(error);
  }
);

/** Normalize an API error into a human-readable message. */
export function errorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; errors?: Array<{ constraints?: Record<string, string> }> } | undefined;
    if (data?.errors?.length) {
      const first = Object.values(data.errors[0].constraints ?? {})[0];
      if (first) return first;
    }
    if (data?.message) return data.message;
    if (err.code === "ECONNABORTED") return "Request timed out";
  }
  return fallback;
}
