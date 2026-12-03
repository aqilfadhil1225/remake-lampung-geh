import type { components } from "@/lib/api/schema";
import type {
  ArticleCard,
  ArticleListPayload,
  PaginationMeta as ApiPaginationMeta,
} from "@/lib/api/endpoints";
import {
  formatShortWib,
  normalizeMediaUrl,
  regionLabel,
  toArticleHref,
} from "@/lib/adapters/home";

type ArticleCardSchema = components["schemas"]["ArticleCard"];

const PLACEHOLDER_IMAGE = "/placeholder-news.svg";

export type ListingArticleCard = {
  id: string;
  title: string;
  excerpt: string;
  href?: string;
  image: string;
  category: string;
  region: string;
  authorName: string;
  publishedAt: string;
  readTimeMinutes: number;
  isLive: boolean;
};

export type PaginationMeta = {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
};

export type ArticleListContext = NonNullable<
  ArticleListPayload["context"]
>;

export type AdaptedArticleList = {
  items: ListingArticleCard[];
  pagination: PaginationMeta | null;
  context: ArticleListContext | null;
};

function cardImage(card: ArticleCardSchema): string {
  return normalizeMediaUrl(
    card.featured_image?.variants.card ??
      card.featured_image?.variants.detail ??
      card.featured_image?.variants.thumbnail,
    PLACEHOLDER_IMAGE,
  );
}

export function adaptListingArticle(card: ArticleCard): ListingArticleCard {
  return {
    id: String(card.id),
    title: card.title,
    excerpt: card.excerpt ?? "",
    href: toArticleHref(card.url),
    image: cardImage(card),
    category: card.category.parent?.name ?? card.category.name,
    region: regionLabel(card.region_scope),
    authorName: card.author?.name ?? "",
    publishedAt: formatShortWib(card.published_at),
    readTimeMinutes: card.reading_time_minutes || 1,
    isLive: card.type === "live_report" && card.live_status === "live",
  };
}

export function adaptListingArticles(
  cards: ArticleCard[] | null | undefined,
): ListingArticleCard[] {
  if (!Array.isArray(cards)) return [];
  return cards.map(adaptListingArticle);
}

export function adaptPaginationMeta(
  meta: ApiPaginationMeta | null | undefined,
): PaginationMeta | null {
  if (!meta || typeof meta !== "object") return null;
  const currentPage = Number(meta.current_page);
  const lastPage = Number(meta.last_page);
  const perPage = Number(meta.per_page);
  const total = Number(meta.total);
  if (
    !Number.isFinite(currentPage) ||
    !Number.isFinite(lastPage) ||
    !Number.isFinite(perPage) ||
    !Number.isFinite(total)
  ) {
    return null;
  }
  return {
    currentPage: Math.max(1, currentPage),
    lastPage: Math.max(1, lastPage),
    perPage: Math.max(1, perPage),
    total: Math.max(0, total),
  };
}

export function adaptArticleList(
  payload: ArticleListPayload | null | undefined,
): AdaptedArticleList {
  if (!payload || typeof payload !== "object") {
    return { items: [], pagination: null, context: null };
  }
  return {
    items: adaptListingArticles(payload.data),
    pagination: adaptPaginationMeta(payload.meta),
    context:
      payload.context && typeof payload.context === "object"
        ? payload.context
        : null,
  };
}
