import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAds,
  getArticleDetail,
  type Advertisement,
  type ArticleDetail,
} from "@/lib/api/endpoints";
import { adaptArticleDetail } from "@/lib/adapters/article-detail";
import type { ArticleDetailView as ArticleDetailViewModel } from "@/lib/adapters/article-detail";
import { ArticleDetailView } from "@/components/article-detail/article-detail-view";
import { SiteShell } from "@/components/site-shell/site-shell";

type RouteParams = {
  year: string;
  month: string;
  day: string;
  slug: string;
};

function isValidParams(params: RouteParams): boolean {
  return (
    /^\d{4}$/.test(params.year) &&
    /^(0[1-9]|1[0-2])$/.test(params.month) &&
    /^(0[1-9]|[12]\d|3[01])$/.test(params.day) &&
    params.slug.trim().length > 0
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const routeParams = await params;
  if (!isValidParams(routeParams)) {
    notFound();
  }

  const detail = await getArticleDetail(
    routeParams.year,
    routeParams.month,
    routeParams.day,
    routeParams.slug,
  );
  if (!detail) {
    notFound();
  }

  const adapted = adaptArticleDetail(detail);
  const title = adapted.seo.metaTitle || adapted.title;
  const description = adapted.seo.metaDescription || adapted.excerpt;

  return {
    title,
    description,
    alternates: adapted.seo.canonicalUrl
      ? { canonical: adapted.seo.canonicalUrl }
      : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: detail.published_at,
      modifiedTime: detail.updated_at,
      images: [{ url: adapted.seo.ogImage }],
    },
  };
}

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

function buildNewsArticleJsonLd(
  detail: ArticleDetail,
  adapted: ArticleDetailViewModel,
): string {
  const pageUrl =
    adapted.seo.canonicalUrl ?? absoluteUrl(detail.url || adapted.href);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: detail.title,
    description:
      detail.seo.meta_description || detail.excerpt || adapted.excerpt,
    image: [absoluteUrl(adapted.seo.ogImage)],
    datePublished: detail.published_at,
    dateModified: detail.updated_at,
    author: {
      "@type": "Person",
      name: detail.author.name,
      ...(detail.author.username
        ? { url: `${siteUrl()}/author/${detail.author.username}` }
        : {}),
    },
    publisher: {
      "@type": "Organization",
      name: "Lampung Geh",
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
  };
  return JSON.stringify(jsonLd).replace(/</g, "\\u003c");
}

export default function ArticlePage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-4 py-16 text-center text-muted">
          Memuat artikel…
        </main>
      }
    >
      <ArticleContent params={params} />
    </Suspense>
  );
}

async function ArticleContent({ params }: { params: Promise<RouteParams> }) {
  const routeParams = await params;
  if (!isValidParams(routeParams)) {
    notFound();
  }

  const [detail, ads] = await Promise.all([
    getArticleDetail(
      routeParams.year,
      routeParams.month,
      routeParams.day,
      routeParams.slug,
    ),
    getAds("article_bottom").catch(() => [] as Advertisement[]),
  ]);
  if (!detail) {
    notFound();
  }

  const adapted = adaptArticleDetail(detail);

  return (
    <SiteShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildNewsArticleJsonLd(detail, adapted) }}
      />
      <ArticleDetailView article={adapted} ads={ads} />
    </SiteShell>
  );
}
