const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export class ApiClientError extends Error {
  readonly status: number;
  readonly path: string;
  readonly data?: unknown;

  constructor(status: number, path: string, message: string, data?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.path = path;
    this.data = data;
  }
}

function resolveBaseUrl(): string {
  return process.env.API_BASE_URL ?? DEFAULT_API_BASE_URL;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const url = `${resolveBaseUrl()}${path}`;
  const apiKey = process.env.INTERNAL_API_KEY;

  const headers = new Headers(init?.headers);
  if (apiKey) {
    headers.set("X-API-Key", apiKey);
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    headers,
    signal: init?.signal ?? AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      data = undefined;
    }
    throw new ApiClientError(
      response.status,
      path,
      `API request failed with status ${response.status} for ${path}`,
      data,
    );
  }

  return (await response.json()) as T;
}
