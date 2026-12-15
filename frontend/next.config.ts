import type { NextConfig } from "next";

type RemotePattern = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>[number];

const enableHttpsHardening =
  process.env.NODE_ENV === "production" &&
  process.env.ENABLE_HSTS_AND_UPGRADE_INSECURE !== "false";

function mediaOriginPattern(): RemotePattern[] {
  const origin = process.env.NEXT_PUBLIC_MEDIA_ORIGIN;
  if (!origin) return [];
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return [];
    return [
      {
        protocol: url.protocol === "https:" ? "https" : "http",
        hostname: url.hostname,
        port: url.port,
        pathname: "/**",
      },
    ];
  } catch {
    return [];
  }
}

const localLaravelPatterns: RemotePattern[] = [
  { protocol: "http", hostname: "127.0.0.1", port: "8000", pathname: "/**" },
  { protocol: "http", hostname: "localhost", port: "8000", pathname: "/**" },
];

function buildContentSecurityPolicy(): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${
      process.env.NODE_ENV !== "production" ? " 'unsafe-eval'" : ""
    }`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://images.unsplash.com${mediaCspSources()}`,
    "font-src 'self' data:",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src 'self' https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (enableHttpsHardening) {
    directives.push("upgrade-insecure-requests");
  }
  return directives.join("; ");
}

function mediaCspSources(): string {
  let sources = "";
  const mediaOrigin = process.env.NEXT_PUBLIC_MEDIA_ORIGIN;
  if (mediaOrigin) {
    try {
      const origin = new URL(mediaOrigin).origin;
      if (origin !== "null") {
        sources += ` ${origin}`;
      }
    } catch {
      // ignore invalid origin
    }
  }
  if (process.env.NODE_ENV !== "production") {
    sources += " http://127.0.0.1:8000 http://localhost:8000";
  }
  return sources;
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    dangerouslyAllowLocalIP:
      process.env.NODE_ENV !== "production" ||
      process.env.ENABLE_HSTS_AND_UPGRADE_INSECURE === "false",
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      ...localLaravelPatterns,
      ...mediaOriginPattern(),
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: buildContentSecurityPolicy(),
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          ...(enableHttpsHardening
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
