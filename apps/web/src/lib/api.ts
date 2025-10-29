import { useCallback } from "react";
import { useAuth } from "./auth";

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface ApiRequestOptions {
  method?: string;
  data?: unknown;
  token?: string;
  signal?: AbortSignal;
  searchParams?: Record<string, string | number | undefined>;
  formData?: FormData;
  headers?: Record<string, string>;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const url = new URL(path, API_URL);
  if (options.searchParams) {
    for (const [key, value] of Object.entries(options.searchParams)) {
      if (value === undefined || value === null) continue;
      url.searchParams.set(key, String(value));
    }
  }

  const headers = new Headers(options.headers ?? {});
  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.data !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.data);
  }

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(url.toString(), {
    method: options.method ?? (options.data || options.formData ? "POST" : "GET"),
    body,
    headers,
    signal: options.signal,
    credentials: "omit",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : await response.text();

  if (!response.ok) {
    const message = isJson && payload?.error ? payload.error : response.statusText;
    const code = isJson && payload?.code ? (payload.code as string) : undefined;
    throw new ApiError(message || "Request failed", response.status, code);
  }

  return payload as T;
}

export function useApi() {
  const { state, logout } = useAuth();
  const token = state?.token;

  const request = useCallback(
    async <T>(path: string, options: Omit<ApiRequestOptions, "token"> = {}) => {
      try {
        return await apiRequest<T>(path, { ...options, token });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          logout();
        }
        throw error;
      }
    },
    [token, logout]
  );

  return {
    request,
    token,
    phone: state?.phone ?? null,
  };
}
