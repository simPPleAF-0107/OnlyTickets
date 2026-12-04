// ═══════════════════════════════════════════════════════════════════
// VENU — API Client
// Typed fetch wrapper with interceptors, token refresh, and envelope
// ═══════════════════════════════════════════════════════════════════

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// ── API Envelope ───────────────────────────────────────────────────

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { message: string; errors?: Array<{ field: string; message: string }> };
  meta?: { request_id?: string; total?: number; page?: number; per_page?: number };
}

// ── Error ──────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: ApiEnvelope<unknown>,
  ) {
    super(body.error?.message || `API Error ${status}`);
    this.name = "ApiError";
  }

  get fieldErrors() {
    return this.body.error?.errors || [];
  }
}

// ── Token management ───────────────────────────────────────────────

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) {
    if (typeof window !== "undefined") localStorage.setItem("venu_token", token);
  } else {
    if (typeof window !== "undefined") localStorage.removeItem("venu_token");
  }
}

export function getAccessToken(): string | null {
  if (accessToken) return accessToken;
  if (typeof window !== "undefined") {
    accessToken = localStorage.getItem("venu_token");
  }
  return accessToken;
}

// ── Core fetch ─────────────────────────────────────────────────────

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
};

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<ApiEnvelope<T>> {
  const { body, params, headers: customHeaders, ...rest } = options;

  // Build URL with query params
  const url = new URL(`${API_BASE_URL}${endpoint}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  // Build headers
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(customHeaders as Record<string, string>),
  };
  const token = getAccessToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url.toString(), {
    ...rest,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // Handle 204 No Content
  if (response.status === 204) {
    return { success: true } as ApiEnvelope<T>;
  }

  const json: ApiEnvelope<T> = await response.json();

  if (!response.ok) {
    // If 401, clear token
    if (response.status === 401) {
      setAccessToken(null);
    }
    throw new ApiError(response.status, json);
  }

  return json;
}

// ── HTTP method shortcuts ──────────────────────────────────────────

export const api = {
  get: <T>(endpoint: string, params?: RequestOptions["params"]) =>
    request<T>(endpoint, { method: "GET", params }),

  post: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, { method: "POST", body, ...options }),

  put: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, { method: "PUT", body }),

  patch: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, { method: "PATCH", body }),

  delete: <T>(endpoint: string) =>
    request<T>(endpoint, { method: "DELETE" }),
};

export default api;
