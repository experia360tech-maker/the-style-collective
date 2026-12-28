import { getApiAuthSession } from "@/lib/api-auth";

const configuredApiBaseUrl = import.meta.env["VITE_API_BASE_URL"];
const apiBaseUrl = configuredApiBaseUrl !== undefined
  ? configuredApiBaseUrl.replace(/\/+$/, "")
  : import.meta.env.DEV ? "" : undefined;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (apiBaseUrl === undefined) {
    throw new ApiError("VITE_API_BASE_URL is not configured.", 0);
  }
  if (!path.startsWith("/")) {
    throw new ApiError("API paths must start with a slash.", 0);
  }

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const token = getApiAuthSession()?.token;
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers });
  const contentType = response.headers.get("content-type") || "";
  const payload: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload !== null && "message" in payload
        ? String(payload.message)
        : `API request failed (${response.status}).`;
    throw new ApiError(message, response.status, payload);
  }
  return payload as T;
}
