import axios, { AxiosError } from "axios";

const API_URL: string = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
export const API_BASE_URL = API_URL;

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  // The session JWT lives in an HttpOnly cookie set by the backend; the browser
  // attaches it automatically on cross-origin requests when credentials are on.
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// On 401 (expired / invalid session) notify the app so it can drop the session.
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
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
