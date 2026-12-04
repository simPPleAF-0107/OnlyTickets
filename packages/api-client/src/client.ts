import type { ApiResponse } from '@venu/shared-types';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiResponse<unknown>,
  ) {
    super(body.error?.message || `Request failed with status ${status}`);
    this.name = 'ApiClientError';
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  getToken?: () => string | null | Promise<string | null>;
  onUnauthorized?: () => void;
  fetcher?: typeof fetch;
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

/** Platform-agnostic HTTP client supporting Web and React Native fetch. */
export class VenuHttpClient {
  private readonly baseUrl: string;
  private readonly getToken?: ApiClientConfig['getToken'];
  private readonly onUnauthorized?: () => void;
  private readonly fetcher: typeof fetch;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getToken = config.getToken;
    this.onUnauthorized = config.onUnauthorized;
    // Wrap global fetch in an arrow function to preserve Window/global binding in browsers
    this.fetcher = config.fetcher ?? ((input, init) => fetch(input, init));
  }

  private buildUrl(path: string, params?: QueryParams): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${cleanPath}`);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    options?: {
      body?: unknown;
      params?: QueryParams;
      headers?: Record<string, string>;
    },
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options?.headers,
    };

    if (this.getToken) {
      const token = await this.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const res = await this.fetcher(this.buildUrl(path, options?.params), {
      method,
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    if (res.status === 204) {
      return { success: true };
    }

    const json = (await res.json()) as ApiResponse<T>;
    if (!res.ok) {
      if (res.status === 401) {
        this.onUnauthorized?.();
      }
      throw new ApiClientError(res.status, json);
    }
    return json;
  }

  get<T>(path: string, params?: QueryParams) {
    return this.request<T>('GET', path, { params });
  }

  post<T>(path: string, body?: unknown, params?: QueryParams) {
    return this.request<T>('POST', path, { body, params });
  }

  patch<T>(path: string, body?: unknown) {
    return this.request<T>('PATCH', path, { body });
  }

  put<T>(path: string, body?: unknown) {
    return this.request<T>('PUT', path, { body });
  }

  delete<T>(path: string) {
    return this.request<T>('DELETE', path);
  }
}
