const DEFAULT_FALLBACK = "/placeholder-news.svg";
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

function tryGetOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const stripped = raw
      .trim()
      .replace(/\/api\/v1\/?$/i, "")
      .replace(/\/+$/, "");
    return new URL(stripped).origin;
  } catch {
    return null;
  }
}

function getBackendOrigins(): Set<string> {
  const origins = new Set<string>([
    "http://127.0.0.1:8000",
    "http://localhost:8000",
  ]);

  const candidates = [
    process.env.LARAVEL_API_URL,
    process.env.API_BASE_URL,
    process.env.NEXT_PUBLIC_MEDIA_ORIGIN,
  ];

  for (const candidate of candidates) {
    const origin = tryGetOrigin(candidate);
    if (origin) {
      origins.add(origin);
    }
  }

  return origins;
}

function toSafeStoragePath(storageRelativePath: string): string | null {
  const trimmed = storageRelativePath.replace(/^\/+/, "");
  if (!trimmed) return null;

  const segments = trimmed.split("/");
  for (const segment of segments) {
    if (
      segment.length === 0 ||
      segment === "." ||
      segment === ".." ||
      segment.includes("\\") ||
      CONTROL_CHARS_RE.test(segment)
    ) {
      return null;
    }
    try {
      const decoded = decodeURIComponent(segment);
      if (
        decoded.length === 0 ||
        decoded === "." ||
        decoded === ".." ||
        decoded.includes("/") ||
        decoded.includes("\\") ||
        CONTROL_CHARS_RE.test(decoded)
      ) {
        return null;
      }
    } catch {
      return null;
    }
  }

  return segments.join("/");
}

export function normalizeMediaUrl(
  url: string | null | undefined,
  fallback = DEFAULT_FALLBACK,
): string {
  if (typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith("/storage/")) {
    const safePath = toSafeStoragePath(trimmed.slice("/storage/".length));
    return safePath ? `/api/media/${safePath}` : fallback;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      const origins = getBackendOrigins();
      if (
        origins.has(parsed.origin) &&
        parsed.pathname.startsWith("/storage/")
      ) {
        const safePath = toSafeStoragePath(
          parsed.pathname.slice("/storage/".length),
        );
        return safePath ? `/api/media/${safePath}` : fallback;
      }
      return trimmed;
    } catch {
      return fallback;
    }
  }

  return fallback;
}
