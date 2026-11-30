import type { components } from "./schema";
import { apiFetch, ApiClientError } from "./client";
import { cacheLife, cacheTag } from "next/cache";

export type HomePayload = components["schemas"]["HomePayload"];
export type NavigationPayload = components["schemas"]["NavigationPayload"];
export type SidebarPayload = components["schemas"]["SidebarPayload"];
export type ArticleDetail = components["schemas"]["ArticleDetail"];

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
