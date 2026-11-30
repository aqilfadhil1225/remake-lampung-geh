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
]);

function normalizePath(path: string): string | null {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) {
    return null;
  }
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1);
  }
  return path;
}

export async function POST(request: Request) {
  const secret = process.env.NEXT_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json(
      { message: "Revalidation secret is not configured." },
      { status: 503 },
    );
  }

  const provided = request.headers.get("x-revalidate-secret") ?? "";
  const providedBuffer = Buffer.from(provided, "utf8");
  const secretBuffer = Buffer.from(secret, "utf8");
  if (
    provided === "" ||
    providedBuffer.byteLength !== secretBuffer.byteLength ||
    !timingSafeEqual(providedBuffer, secretBuffer)
  ) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  if (typeof payload !== "object" || payload === null) {
    return NextResponse.json(
      { message: "Invalid payload." },
      { status: 422 },
    );
  }

  const body = payload as { event?: unknown; paths?: unknown; tags?: unknown };

  if (typeof body.event !== "string" || !ALLOWED_EVENTS.has(body.event)) {
    return NextResponse.json(
      { message: "Invalid or missing event." },
      { status: 422 },
    );
  }

  const normalizedPaths: string[] = [];
  if (body.paths !== undefined) {
    if (
      !Array.isArray(body.paths) ||
      body.paths.some((p) => typeof p !== "string")
    ) {
      return NextResponse.json(
        { message: "Invalid paths payload." },
        { status: 422 },
      );
    }
    for (const rawPath of body.paths as string[]) {
      const normalized = normalizePath(rawPath);
      if (normalized === null) {
        return NextResponse.json(
          { message: "Invalid path in paths payload." },
          { status: 422 },
        );
      }
      normalizedPaths.push(normalized);
    }
  }

  let validatedTags: string[] = [];
  if (body.tags !== undefined) {
    if (
      !Array.isArray(body.tags) ||
      body.tags.some((t) => typeof t !== "string" || t.length === 0)
    ) {
      return NextResponse.json(
        { message: "Invalid tags payload." },
        { status: 422 },
      );
    }
    validatedTags = body.tags as string[];
  }

  for (const path of normalizedPaths) {
    revalidatePath(path);
  }
  for (const tag of validatedTags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json({
    revalidated: true,
    event: body.event,
    paths: normalizedPaths,
    tags: validatedTags,
    timestamp: new Date().toISOString(),
  });
}
