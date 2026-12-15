import { NextResponse } from "next/server";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/avif",
]);

const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;
const URL_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

function getBackendOrigin(): string {
  const raw =
    process.env.LARAVEL_API_URL ||
    process.env.API_BASE_URL ||
    "http://127.0.0.1:8000";
  const stripped = raw
    .trim()
    .replace(/\/api\/v1\/?$/i, "")
    .replace(/\/+$/, "");
  return new URL(stripped).origin;
}

function validatePathSegments(segments: string[] | undefined): string | null {
  if (!Array.isArray(segments) || segments.length === 0) {
    return null;
  }

  const safeSegments: string[] = [];

  for (const rawSegment of segments) {
    if (typeof rawSegment !== "string" || rawSegment.length === 0) {
      return null;
    }

    let decoded: string;
    try {
      decoded = decodeURIComponent(rawSegment);
    } catch {
      return null;
    }

    for (const candidate of [rawSegment, decoded]) {
      if (
        candidate.length === 0 ||
        candidate === "." ||
        candidate === ".." ||
        CONTROL_CHARS_RE.test(candidate) ||
        candidate.includes("\\") ||
        candidate.includes("/") ||
        URL_SCHEME_RE.test(candidate)
      ) {
        return null;
      }
    }

    safeSegments.push(encodeURIComponent(decoded));
  }

  return safeSegments.join("/");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const safePath = validatePathSegments(path);

  if (!safePath) {
    return NextResponse.json(
      { message: "Invalid media path." },
      { status: 400 },
    );
  }

  const backendOrigin = getBackendOrigin();
  const upstreamUrl = new URL(`/storage/${safePath}`, backendOrigin);

  if (
    upstreamUrl.origin !== backendOrigin ||
    !upstreamUrl.pathname.startsWith("/storage/")
  ) {
    return NextResponse.json(
      { message: "Invalid media path." },
      { status: 400 },
    );
  }

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(upstreamUrl.toString(), {
      method: "GET",
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
  } catch {
    return NextResponse.json(
      { message: "Media not found." },
      { status: 404 },
    );
  }

  if (!upstreamResponse.ok) {
    return NextResponse.json(
      { message: "Media not found." },
      { status: 404 },
    );
  }

  const rawContentType = upstreamResponse.headers.get("content-type") ?? "";
  const mimeType = rawContentType.split(";")[0]?.trim().toLowerCase() ?? "";

  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    return NextResponse.json(
      { message: "Unsupported media type." },
      { status: 415 },
    );
  }

  const body = await upstreamResponse.arrayBuffer();

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": rawContentType || mimeType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
