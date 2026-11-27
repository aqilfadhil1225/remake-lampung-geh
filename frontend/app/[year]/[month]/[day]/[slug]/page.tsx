import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticleDetail } from "@/lib/api/endpoints";
import { adaptArticleDetail } from "@/lib/adapters/article-detail";
import { ArticleDetailView } from "@/components/article-detail/article-detail-view";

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

  const detail = await getArticleDetail(
    routeParams.year,
    routeParams.month,
    routeParams.day,
    routeParams.slug,
  );
  if (!detail) {
    notFound();
  }

  return <ArticleDetailView article={adaptArticleDetail(detail)} />;
}
