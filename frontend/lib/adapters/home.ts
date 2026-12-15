import type { components } from "@/lib/api/schema";
import type { HomePayload, NavigationPayload } from "@/lib/api/endpoints";
import type { Article } from "@/lib/articles";
import {
  adaptNavigation,
  type AdaptedNavigation,
} from "@/lib/adapters/navigation";
import { normalizeMediaUrl } from "@/lib/media";

export { normalizeMediaUrl };

type ArticleCard = components["schemas"]["ArticleCard"];
type CategoryNode = components["schemas"]["CategoryNode"];
type Tag = components["schemas"]["Tag"];

export type AdaptedHomeData = {
  articles: Article[];
  categories: { name: string; description: string }[];
  regions: string[];
  dateLabel: string;
  navigation: AdaptedNavigation;
};

export function sanitizeUrl(
  url: string | null | undefined,
  fallback = "/placeholder-news.svg",
): string {
  if (typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  ) {
    return trimmed;
  }
  return fallback;
}

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const fullDateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const topBarDateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatShortWib(iso: string): string {
  const date = toDate(iso);
  return date ? shortDateFormatter.format(date) : "";
}

export function formatFullWib(iso: string): string {
  const date = toDate(iso);
  return date ? `${fullDateFormatter.format(date)} WIB` : "";
}

function authorInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "LG";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export function regionLabel(
  scope: ArticleCard["region_scope"],
): string {
  switch (scope) {
    case "bandar_lampung":
      return "Bandar Lampung";
    case "lampung":
      return "Lampung";
    case "nasional":
      return "Nasional";
    default:
      return "Lampung";
  }
}

export function toArticleHref(url: string | null | undefined): string | undefined {
  const sanitized = sanitizeUrl(url, "");
  if (!sanitized || sanitized.startsWith("//")) return undefined;
  if (sanitized === "/") return sanitized;
  return sanitized.endsWith("/") ? sanitized.slice(0, -1) : sanitized;
}

function toArticle(card: ArticleCard): Article {
  return {
    id: String(card.id),
    title: card.title,
    excerpt: card.excerpt ?? "",
    category: card.category.parent?.name ?? card.category.name,
    subCategory: card.category.parent ? card.category.name : "",
    region: regionLabel(card.region_scope),
    author: card.author.name,
    authorInitials: authorInitials(card.author.name),
    publishedAt: formatShortWib(card.published_at),
    fullDate: formatFullWib(card.published_at),
    readTime: card.reading_time_minutes || 1,
    isHeadline: false,
    isLive: card.type === "live_report" && card.live_status === "live",
    isRecommended: false,
    isFeatured: false,
    hasVideo: Boolean(card.video_url),
    videoPlatform: card.video_url ? "Video" : undefined,
    image: normalizeMediaUrl(
      card.featured_image?.variants.card ??
        card.featured_image?.variants.detail ??
        card.featured_image?.variants.thumbnail,
    ),
    caption: card.featured_image?.caption ?? "",
    credit: card.featured_image?.credit ?? "",
    body: [card.excerpt ?? card.title],
    href: toArticleHref(card.url),
  };
}

function mergeFlags(target: Article, source: Article): void {
  target.isHeadline ||= source.isHeadline;
  target.isRecommended ||= source.isRecommended;
  target.isFeatured ||= source.isFeatured;
  target.isLive ||= source.isLive;
  target.hasVideo ||= source.hasVideo;
  if (!target.videoPlatform && source.videoPlatform) {
    target.videoPlatform = source.videoPlatform;
  }
}

function adaptCategories(
  home: HomePayload,
  navigation: NavigationPayload,
): { name: string; description: string }[] {
  const nodes: CategoryNode[] =
    home.categories_shortcut.length > 0
      ? home.categories_shortcut
      : navigation.header_categories;
  return nodes.map((node) => ({
    name: node.name,
    description:
      node.description ??
      node.children
        .map((child) => child.name)
        .slice(0, 3)
        .join(", "),
  }));
}

function adaptRegions(navigation: NavigationPayload): string[] {
  const tags: Tag[] = navigation.region_tags;
  return tags.map((tag) => tag.name);
}

function adaptDateLabel(home: HomePayload): string {
  const candidates = [
    ...home.hero_slider,
    ...home.breaking_news,
    ...home.terkini_sidebar,
    ...home.latest_posts.items,
  ];
  for (const card of candidates) {
    const date = toDate(card.published_at);
    if (date) {
      return topBarDateFormatter.format(date);
    }
  }
  return "";
}

export function adaptHomeAndNavigation(
  home: HomePayload,
  navigation: NavigationPayload,
): AdaptedHomeData {
  const blocks: { cards: ArticleCard[]; flags: Partial<Article> }[] = [
    { cards: home.hero_slider, flags: { isHeadline: true } },
    { cards: home.breaking_news, flags: {} },
    { cards: home.recommended, flags: { isRecommended: true } },
    { cards: home.featured_news, flags: { isFeatured: true } },
    { cards: home.featured_video, flags: {} },
    { cards: home.pemerintahan, flags: {} },
    { cards: home.olahraga, flags: {} },
    { cards: home.terkini_sidebar, flags: {} },
    { cards: home.berita_terkini, flags: {} },
    { cards: home.latest_posts.items, flags: {} },
    ...home.mega_menu_news.map((entry) => ({
      cards: entry.articles,
      flags: {},
    })),
  ];

  const byId = new Map<string, Article>();
  for (const block of blocks) {
    for (const card of block.cards) {
      const id = String(card.id);
      const existing = byId.get(id);
      const adapted = toArticle(card);
      adapted.isHeadline = block.flags.isHeadline ?? false;
      adapted.isRecommended = block.flags.isRecommended ?? false;
      adapted.isFeatured = block.flags.isFeatured ?? false;
      if (existing) {
        mergeFlags(existing, adapted);
      } else {
        byId.set(id, adapted);
      }
    }
  }

  return {
    articles: [...byId.values()],
    categories: adaptCategories(home, navigation),
    regions: adaptRegions(navigation),
    dateLabel: adaptDateLabel(home),
    navigation: adaptNavigation(navigation),
  };
}
