import type { MetadataRoute } from "next";
import { getArticles, getCategories } from "@/lib/api/endpoints";
import { toArticleHref } from "@/lib/adapters/home";

const DEFAULT_SITE_URL = "http://127.0.0.1:3000";

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL).replace(
    /\/+$/,
    "",
  );
}

function absoluteUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const base = siteUrl();
  return `${base}${url.startsWith("/") ? url : `/${url}`}`;
}

type CategoryLike = {
  url: string;
  children?: CategoryLike[];
};

function collectCategoryUrls(
  node: CategoryLike,
  seen: Set<string>,
  entries: MetadataRoute.Sitemap,
): void {
  const url = absoluteUrl(node.url);
  if (!seen.has(url)) {
    seen.add(url);
    entries.push({
      url,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }
  for (const child of node.children ?? []) {
    collectCategoryUrls(child, seen, entries);
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${base}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/pedoman-media`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  try {
    const categories = await getCategories();
    const seen = new Set<string>();
    for (const node of categories) {
      collectCategoryUrls(node, seen, entries);
    }
  } catch (error) {
    console.warn(
      "LampungGeh sitemap: categories fetch failed; skipping category URLs.",
      error instanceof Error ? error.message : error,
    );
  }

  try {
    const { data } = await getArticles({ per_page: 50 });
    const seen = new Set(entries.map((entry) => entry.url));
    for (const card of data) {
      const href = toArticleHref(card.url);
      if (!href) continue;
      const url = absoluteUrl(href);
      if (seen.has(url)) continue;
      seen.add(url);
      entries.push({
        url,
        lastModified: card.published_at,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch (error) {
    console.warn(
      "LampungGeh sitemap: articles fetch failed; skipping article URLs.",
      error instanceof Error ? error.message : error,
    );
  }

  return entries;
}
