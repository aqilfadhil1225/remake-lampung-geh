import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

const ALLOWED_EVENTS = new Set([
  "article.published",
  "article.updated",
  "article.archived",
  "live_report.entry_added",
  "comment.approved",
  "page.updated",
  "navigation.updated",
  "advertisement.updated",
]);

const MAX_BODY_BYTES = 16384;
const MAX_ARRAY_ITEMS = 50;
const ALLOWED_KEYS = new Set(["event", "paths", "tags"]);

const NO_STORE = { "Cache-Control": "no-store" } as const;

function jsonError(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: NO_STORE });
}

function normalizePath(path: string): string | null {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) {
    return null;
  }
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1);
  }
  return path;
}

function hasJsonContentType(request: Request): boolean {
  const contentType = request.headers.get("content-type");
  if (!contentType) return false;
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  return mediaType === "application/json";
}

export async function POST(request: Request) {
  const secret = process.env.NEXT_REVALIDATE_SECRET;
  if (!secret) {
    return jsonError("Revalidation secret is not configured.", 503);
  }

  const provided = request.headers.get("x-revalidate-secret") ?? "";
  const providedBuffer = Buffer.from(provided, "utf8");
  const secretBuffer = Buffer.from(secret, "utf8");
  if (
    provided === "" ||
    providedBuffer.byteLength !== secretBuffer.byteLength ||
    !timingSafeEqual(providedBuffer, secretBuffer)
  ) {
    return jsonError("Unauthorized", 401);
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

  if (typeof body.event !== "string" || !ALLOWED_EVENTS.has(body.event)) {
    return jsonError("Invalid or missing event.", 422);
  }

  const normalizedPaths: string[] = [];
  if (body.paths !== undefined) {
    if (
      !Array.isArray(body.paths) ||
      body.paths.length > MAX_ARRAY_ITEMS ||
      body.paths.some((p) => typeof p !== "string")
    ) {
      return jsonError("Invalid paths payload.", 422);
    }
    for (const rawPath of body.paths as string[]) {
      const normalized = normalizePath(rawPath);
      if (normalized === null) {
        return jsonError("Invalid path in paths payload.", 422);
      }
      normalizedPaths.push(normalized);
    }
  }

  let validatedTags: string[] = [];
  if (body.tags !== undefined) {
    if (
      !Array.isArray(body.tags) ||
      body.tags.length > MAX_ARRAY_ITEMS ||
      body.tags.some((t) => typeof t !== "string" || t.length === 0)
    ) {
      return jsonError("Invalid tags payload.", 422);
    }
    validatedTags = body.tags as string[];
  }

  for (const path of normalizedPaths) {
    revalidatePath(path);
  }
  for (const tag of validatedTags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json(
    {
      revalidated: true,
      event: body.event,
      paths: normalizedPaths,
      tags: validatedTags,
      timestamp: new Date().toISOString(),
    },
    { headers: NO_STORE },
  );
}
