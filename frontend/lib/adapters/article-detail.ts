import type { components } from "@/lib/api/schema";
import type { ArticleDetail } from "@/lib/api/endpoints";
import { sanitizeArticleHtml } from "@/lib/security/sanitize-html";
import {
  formatFullWib,
  formatShortWib,
  normalizeMediaUrl,
  regionLabel,
  sanitizeUrl,
  toArticleHref,
} from "@/lib/adapters/home";

type ArticleCard = components["schemas"]["ArticleCard"];
type LiveReportEntry = components["schemas"]["LiveReportEntry"];
type Comment = components["schemas"]["Comment"];

const PLACEHOLDER_IMAGE = "/placeholder-news.svg";

export type ArticleHero = {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  width?: number;
  height?: number;
};

export type LiveReportEntryView = {
  id: string;
  timeWib: string;
  title: string;
  authorName: string;
  imageUrl?: string;
  content: string;
  publishedAt: string;
};

export type RelatedArticleView = {
  id: string;
  title: string;
  excerpt: string;
  href?: string;
  image: string;
  category: string;
  publishedAt: string;
  readTimeMinutes: number;
};

export type ArticleCommentView = {
  id: string;
  guestName: string;
  guestWebsite?: string;
  createdAt: string;
  content: string;
  replies: ArticleCommentReplyView[];
};

export type ArticleCommentReplyView = {
  id: string;
  guestName: string;
  guestWebsite?: string;
  createdAt: string;
  content: string;
};

export type ArticleDetailView = {
  id: string;
  title: string;
  excerpt: string;
  href: string;
  type: "standard" | "live_report";
  liveStatus: "live" | "ended" | null;
  isLive: boolean;
  categoryName: string;
  categoryParentName: string;
  categoryUrl?: string;
  region: string;
  regionScope: ArticleCard["region_scope"];
  authorName: string;
  authorUsername?: string;
  editorName?: string;
  publishedAt: string;
  publishedShort: string;
  updatedAt: string;
  readTimeMinutes: number;
  viewsCount: number;
  isSponsored: boolean;
  sponsorName?: string | null;
  hasVideo: boolean;
  videoUrl?: string;
  hero: ArticleHero | null;
  sanitizedContent: string;
  tags: { name: string; slug: string; url: string }[];
  liveReportEntries: LiveReportEntryView[];
  relatedArticles: RelatedArticleView[];
  comments: ArticleCommentView[];
  seo: {
    metaTitle: string;
    metaDescription: string;
    canonicalUrl?: string;
    ogImage: string;
  };
};

function optionalUrl(url: string | null | undefined): string | undefined {
  const sanitized = sanitizeUrl(url, "");
  return sanitized || undefined;
}

function imageUrl(url: string | null | undefined): string {
  return normalizeMediaUrl(url, PLACEHOLDER_IMAGE);
}

function toHero(detail: ArticleDetail): ArticleHero | null {
  const image = detail.featured_image;
  if (!image) return null;
  const src = imageUrl(
    image.variants.detail ?? image.variants.card ?? image.variants.og_image,
  );
  return {
    src,
    alt: detail.title,
    caption: image.caption ?? "",
    credit: image.credit ?? "",
    width: image.width,
    height: image.height,
  };
}

function toLiveEntry(entry: LiveReportEntry): LiveReportEntryView {
  return {
    id: String(entry.id),
    timeWib: entry.time_wib,
    title: entry.title,
    authorName: entry.author_name,
    imageUrl: normalizeMediaUrl(entry.image_url, "") || undefined,
    content: sanitizeArticleHtml(entry.content),
    publishedAt: formatFullWib(entry.published_at),
  };
}

function toRelatedArticle(card: ArticleCard): RelatedArticleView {
  return {
    id: String(card.id),
    title: card.title,
    excerpt: card.excerpt ?? "",
    href: toArticleHref(card.url),
    image: imageUrl(
      card.featured_image?.variants.card ??
        card.featured_image?.variants.detail ??
        card.featured_image?.variants.thumbnail,
    ),
    category: card.category.parent?.name ?? card.category.name,
    publishedAt: formatShortWib(card.published_at),
    readTimeMinutes: card.reading_time_minutes || 1,
  };
}

function toCommentReply(reply: NonNullable<Comment["replies"]>[number]) {
  return {
    id: String(reply.id),
    guestName: reply.guest_name,
    guestWebsite: optionalUrl(reply.guest_website),
    createdAt: formatFullWib(reply.created_at),
    content: reply.content,
  };
}

function toComment(comment: Comment): ArticleCommentView {
  return {
    id: String(comment.id),
    guestName: comment.guest_name,
    guestWebsite: optionalUrl(comment.guest_website),
    createdAt: formatFullWib(comment.created_at),
    content: comment.content,
    replies: (comment.replies ?? []).map(toCommentReply),
  };
}

export function adaptArticleDetail(detail: ArticleDetail): ArticleDetailView {
  const ogImage =
    optionalUrl(detail.seo.og_image) ??
    optionalUrl(detail.featured_image?.variants.og_image) ??
    PLACEHOLDER_IMAGE;

  return {
    id: String(detail.id),
    title: detail.title,
    excerpt: detail.excerpt ?? "",
    href: toArticleHref(detail.url) ?? "",
    type: detail.type,
    liveStatus: detail.live_status ?? null,
    isLive: detail.type === "live_report" && detail.live_status === "live",
    categoryName: detail.category.name,
    categoryParentName: detail.category.parent?.name ?? "",
    categoryUrl: optionalUrl(detail.category.url),
    region: regionLabel(detail.region_scope),
    regionScope: detail.region_scope,
    authorName: detail.author.name,
    authorUsername: detail.author.username,
    editorName: detail.editor?.name ?? undefined,
    publishedAt: formatFullWib(detail.published_at),
    publishedShort: formatShortWib(detail.published_at),
    updatedAt: formatFullWib(detail.updated_at),
    readTimeMinutes: detail.reading_time_minutes || 1,
    viewsCount: detail.views_count,
    isSponsored: detail.is_sponsored,
    sponsorName: detail.sponsor_name,
    hasVideo: Boolean(detail.video_url),
    videoUrl: optionalUrl(detail.video_url),
    hero: toHero(detail),
    sanitizedContent: sanitizeArticleHtml(detail.content),
    tags: detail.tags.map((tag) => ({
      name: tag.name,
      slug: tag.slug,
      url: sanitizeUrl(tag.url, ""),
    })),
    liveReportEntries: detail.live_report_entries.map(toLiveEntry),
    relatedArticles: detail.related_articles.map(toRelatedArticle),
    comments: detail.comments.map(toComment),
    seo: {
      metaTitle: detail.seo.meta_title,
      metaDescription: detail.seo.meta_description,
      canonicalUrl: optionalUrl(detail.seo.canonical_url),
      ogImage,
    },
  };
}
