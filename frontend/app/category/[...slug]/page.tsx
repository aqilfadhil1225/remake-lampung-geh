import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticles, getCategories } from "@/lib/api/endpoints";
import type { CategoryNode } from "@/lib/api/endpoints";
import { adaptArticleList } from "@/lib/adapters/listing";
import { ArticleListGrid } from "@/components/listing/article-list-grid";
import { PaginationNav } from "@/components/listing/pagination-nav";
import { SiteShell } from "@/components/site-shell/site-shell";

type RouteParams = { slug: string[] };
type SearchParams = { page?: string };

type CategoryMatch = {
  node: CategoryNode;
  parent: CategoryNode | null;
  child: CategoryNode["children"][number] | null;
};

function slugify(value: string): string {
  return value.trim().toLowerCase();
}

async function resolveCategory(slug: string[]): Promise<CategoryMatch | null> {
  const categories = await getCategories();
  const segments = slug.map(slugify);

  if (segments.length === 1) {
    const [segment] = segments;
    for (const node of categories) {
      if (slugify(node.slug) === segment) {
        return { node, parent: null, child: null };
      }
      const child = node.children.find(
        (c) => slugify(c.slug) === segment,
      );
      if (child) {
        return { node, parent: node, child };
      }
    }
    return null;
  }

  if (segments.length === 2) {
    const [parentSlug, childSlug] = segments;
    for (const node of categories) {
      if (slugify(node.slug) !== parentSlug) continue;
      const child = node.children.find(
        (c) => slugify(c.slug) === childSlug,
      );
      if (child) {
        return { node, parent: node, child };
      }
    }
  }

  return null;
}

function matchedSlug(match: CategoryMatch): string {
  return match.child ? match.child.slug : match.node.slug;
}

function matchedName(match: CategoryMatch): string {
  return match.child ? match.child.name : match.node.name;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const match = await resolveCategory(slug);
  if (!match) {
    notFound();
  }
  const name = matchedName(match);
  return {
    title: `Category : ${name}`,
    description: match.node.description ?? `Berita ${name} di Lampung Geh.`,
  };
}

export default function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center text-muted sm:px-6">
          Memuat kategori…
        </main>
      }
    >
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryContent({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const match = await resolveCategory(slug);
  if (!match) {
    notFound();
  }

  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const list = adaptArticleList(
    await getArticles({
      category: matchedSlug(match),
      page: pageNumber,
    }),
  );

  const basePath = `/category/${slug.join("/")}`;
  const siblings = match.node.children.filter(
    (child) => child.slug !== match.child?.slug,
  );

  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-brand">
            Beranda
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-body">{matchedName(match)}</span>
        </nav>

        <header className="mt-4 border-b border-border-subtle pb-5">
          <h1 className="font-serif text-3xl font-extrabold text-heading sm:text-4xl">
            {matchedName(match)}
          </h1>
          {match.node.description && (
            <p className="mt-2 max-w-2xl text-sm text-muted">
              {match.node.description}
            </p>
          )}
        </header>

        {siblings.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {match.child && (
              <Link
                href={`/category/${match.node.slug}`}
                className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-semibold text-body hover:border-brand hover:text-brand"
              >
                Semua {match.node.name}
              </Link>
            )}
            {siblings.map((child) => (
              <Link
                key={child.id}
                href={`/category/${match.node.slug}/${child.slug}`}
                className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-semibold text-body hover:border-brand hover:text-brand"
              >
                {child.name}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-8">
          <ArticleListGrid items={list.items} />
        </div>

        <PaginationNav pagination={list.pagination} basePath={basePath} />
      </main>
    </SiteShell>
  );
}
