// ═══════════════════════════════════════════════════════════════════
// OnlyTickets (VENU) — Web API Client Wrapper
// Connects apps/web to @venu/api-client SDK with browser token storage
// ═══════════════════════════════════════════════════════════════════

import {
  ApiClientError,
  VenuHttpClient,
  createOnlyTicketsApi,
} from "@venu/api-client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const ApiError = ApiClientError;

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (typeof window !== "undefined") {
    if (token) {
      localStorage.setItem("venu_token", token);
    } else {
      localStorage.removeItem("venu_token");
    }
  }
}

export function getAccessToken(): string | null {
  if (accessToken) return accessToken;
  if (typeof window !== "undefined") {
    accessToken = localStorage.getItem("venu_token");
  }
  return accessToken;
}

export const httpClient = new VenuHttpClient({
  baseUrl: API_BASE_URL,
  getToken: () => getAccessToken(),
  onUnauthorized: () => setAccessToken(null),
});

/** Typed SDK client shared across TanStack Query hooks and stores. */
export const venuApi = createOnlyTicketsApi(httpClient);

export const api = {
  get: <T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined | null>,
  ) => httpClient.get<T>(endpoint, params),
  post: <T>(
    endpoint: string,
    body?: unknown,
    params?: Record<string, string | number | boolean | undefined | null>,
  ) => httpClient.post<T>(endpoint, body, params),
  put: <T>(endpoint: string, body?: unknown) =>
    httpClient.put<T>(endpoint, body),
  patch: <T>(endpoint: string, body?: unknown) =>
    httpClient.patch<T>(endpoint, body),
  delete: <T>(endpoint: string) => httpClient.delete<T>(endpoint),
};

export default venuApi;
