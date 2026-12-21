import type { components } from "./schema";
import { apiFetch, ApiClientError } from "./client";
import { cacheLife, cacheTag } from "next/cache";

export type HomePayload = components["schemas"]["HomePayload"];
export type NavigationPayload = components["schemas"]["NavigationPayload"];
export type SidebarPayload = components["schemas"]["SidebarPayload"];
export type ArticleDetail = components["schemas"]["ArticleDetail"];
export type ArticleCard = components["schemas"]["ArticleCard"];
export type CategoryNode = components["schemas"]["CategoryNode"];
export type Tag = components["schemas"]["Tag"];
export type StaticPage = components["schemas"]["StaticPage"];
export type NewsSitemapItem = components["schemas"]["NewsSitemapItem"];
export type PaginationMeta = components["schemas"]["PaginationMeta"];

export interface Advertisement {
  id: number;
  title: string;
  slot: "home_top" | "home_mid" | "sidebar" | "article_bottom" | string;
  image_url: string;
  target_url?: string | null;
  alt_text?: string | null;
  starts_at?: string | null;
  expires_at?: string | null;
  sort_order: number;
}

export interface ArticleListContext {
  type?: "category" | "tag" | "author" | "archive" | "search";
  label?: string;
  description?: string | null;
}

export interface ArticleListPayload {
  data: ArticleCard[];
  context?: ArticleListContext | null;
  meta: PaginationMeta;
  links?: components["schemas"]["PaginationLinks"];
}

export interface AuthorProfilePayload {
  author: components["schemas"]["AuthorSummary"];
  articles: ArticleCard[];
  meta: PaginationMeta;
}

export interface ArticleListParams {
  category?: string;
  tag?: string;
  author?: string;
  year?: string;
  month?: string;
  q?: string;
  page?: number;
  per_page?: number;
}

interface ApiEnvelope<T> {
  data: T;
}

export async function getHomePayload(): Promise<HomePayload> {
  "use cache";
  cacheLife("minutes");
  cacheTag("home");
  const res = await apiFetch<ApiEnvelope<HomePayload>>("/home");
  return res.data;
}

export async function getNavigationPayload(): Promise<NavigationPayload> {
  "use cache";
  cacheLife("minutes");
  cacheTag("navigation");
  const res = await apiFetch<ApiEnvelope<NavigationPayload>>("/navigation");
  return res.data;
}

export async function getSidebarPayload(): Promise<SidebarPayload> {
  "use cache";
  cacheLife("minutes");
  cacheTag("sidebar");
  const res = await apiFetch<ApiEnvelope<SidebarPayload>>("/sidebar");
  return res.data;
}

export async function getAds(slot?: string): Promise<Advertisement[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("ads");
  const query = slot ? `?slot=${encodeURIComponent(slot)}` : "";
  const res = await apiFetch<ApiEnvelope<Advertisement[]>>(`/ads${query}`);
  return res.data;
}

export async function getArticleDetail(
  year: string,
  month: string,
  day: string,
  slug: string,
): Promise<ArticleDetail | null> {
  "use cache";
  cacheLife("minutes");
  const path = `/articles/${encodeURIComponent(year)}/${encodeURIComponent(month)}/${encodeURIComponent(day)}/${encodeURIComponent(slug)}`;
  const slugTag = `article:${year}/${month}/${day}/${slug}`;
  try {
    const res = await apiFetch<ApiEnvelope<ArticleDetail>>(path);
    cacheTag("articles", slugTag, `article:${res.data.id}`);
    return res.data;
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) {
      cacheTag("articles", slugTag);
      return null;
    }
    throw error;
  }
}

function normalizeArticleListParams(
  params?: ArticleListParams,
): Record<string, string | number> {
  const query: Record<string, string | number> = {};
  if (!params) return query;
  const stringFields = [
    "category",
    "tag",
    "author",
    "year",
    "month",
  ] as const;
  for (const field of stringFields) {
    const value = params[field];
    if (typeof value === "string" && value.trim().length > 0) {
      query[field] = value.trim();
    }
  }
  if (typeof params.q === "string") {
    const q = params.q.trim().slice(0, 120);
    if (q.length > 0) query.q = q;
  }
  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    query.page = Math.max(1, Math.floor(params.page));
  }
  if (
    typeof params.per_page === "number" &&
    Number.isFinite(params.per_page)
  ) {
    query.per_page = Math.max(1, Math.floor(params.per_page));
  }
  return query;
}

function articleListFilterTag(query: Record<string, string | number>): string {
  if (typeof query.category === "string") return `category:${query.category}`;
  if (typeof query.tag === "string") return `tag:${query.tag}`;
  if (typeof query.author === "string") return `author:${query.author}`;
  if (typeof query.year === "string") {
    return `archive:${query.year}-${String(query.month ?? "")}`;
  }
  if (typeof query.q === "string") return "search";
  return "articles:all";
}

export async function getArticles(
  params?: ArticleListParams,
): Promise<ArticleListPayload> {
  "use cache";
  cacheLife("minutes");
  const query = normalizeArticleListParams(params);
  cacheTag("articles", articleListFilterTag(query));
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    search.set(key, String(value));
  }
  const suffix = search.size > 0 ? `?${search.toString()}` : "";
  return apiFetch<ArticleListPayload>(`/articles${suffix}`);
}

export async function getCategories(): Promise<CategoryNode[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories", "navigation");
  const res = await apiFetch<ApiEnvelope<CategoryNode[]>>("/categories");
  return res.data;
}

export async function getTags(): Promise<Tag[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("tags", "navigation");
  const res = await apiFetch<ApiEnvelope<Tag[]>>("/tags");
  return res.data;
}

export async function getAuthorProfile(
  username: string,
): Promise<AuthorProfilePayload | null> {
  "use cache";
  cacheLife("minutes");
  const safeUsername = username.trim();
  cacheTag("authors", `author:${safeUsername}`);
  try {
    const res = await apiFetch<ApiEnvelope<AuthorProfilePayload>>(
      `/authors/${encodeURIComponent(safeUsername)}`,
    );
    return res.data;
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getStaticPage(
  slug: "about" | "pedoman-media" | "kontak" | "redaksi",
): Promise<StaticPage | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages", `page:${slug}`);
  try {
    const res = await apiFetch<ApiEnvelope<StaticPage>>(
      `/pages/${encodeURIComponent(slug)}`,
    );
    return res.data;
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getNewsSitemap(): Promise<NewsSitemapItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("sitemap", "articles");
  const res = await apiFetch<ApiEnvelope<NewsSitemapItem[]>>("/sitemap/news");
  return res.data;
}
