import { apiFetch, ApiClientError } from "@/lib/api/client";
import { NextResponse } from "next/server";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const MAX_BODY_BYTES = 8192;

const ALLOWED_KEYS = new Set([
  "parent_id",
  "guest_name",
  "guest_email",
  "guest_website",
  "content",
  "turnstile_token",
  "hp_field",
]);

function jsonError(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: NO_STORE });
}

function hasJsonContentType(request: Request): boolean {
  const contentType = request.headers.get("content-type");
  if (!contentType) return false;
  return contentType.trim().toLowerCase().startsWith("application/json");
}

function upstreamMessage(data: unknown, fallback: string): string {
  if (typeof data === "object" && data !== null) {
    const message = (data as Record<string, unknown>).message;
    if (typeof message === "string" && message.length > 0) {
      return message;
    }
  }
  return fallback;
}

function upstreamErrors(data: unknown): Record<string, string[]> | undefined {
  if (typeof data === "object" && data !== null) {
    const errors = (data as Record<string, unknown>).errors;
    if (typeof errors === "object" && errors !== null) {
      return errors as Record<string, string[]>;
    }
  }
  return undefined;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return jsonError("Invalid article ID.", 400);
  }

  if (!hasJsonContentType(request)) {
    return jsonError("Unsupported Media Type", 415);
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const parsedLength = Number(contentLength);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      return jsonError("Payload too large.", 413);
    }
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return jsonError("Payload too large.", 413);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonError("Invalid JSON payload.", 400);
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return jsonError("Invalid payload.", 422);
  }

  const body = payload as Record<string, unknown>;
  for (const key of Object.keys(body)) {
    if (!ALLOWED_KEYS.has(key)) {
      return jsonError("Unknown fields in payload.", 422);
    }
  }

  try {
    const result = await apiFetch<{
      message?: string;
      data?: { id?: number; status?: string; created_at?: string };
    }>(`/articles/${id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    return NextResponse.json(result ?? { queued: true }, {
      status: 201,
      headers: NO_STORE,
    });
  } catch (error) {
    if (error instanceof ApiClientError) {
      if (error.status === 404) {
        return jsonError("Article not found.", 404);
      }
      if (error.status === 422) {
        const errors = upstreamErrors(error.data);
        return NextResponse.json(
          {
            message: upstreamMessage(error.data, "Validation failed."),
            ...(errors ? { errors } : {}),
          },
          { status: 422, headers: NO_STORE },
        );
      }
      if (error.status === 429) {
        return jsonError("Too many requests.", 429);
      }
    }
    return jsonError("Failed to submit comment.", 502);
  }
}
