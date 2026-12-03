import Link from "next/link";
import type { ListingArticleCard } from "@/lib/adapters/listing";

export function ArticleListGrid({ items }: { items: ListingArticleCard[] }) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-border-subtle bg-surface px-6 py-12 text-center text-sm text-muted">
        Tidak ada berita yang ditemukan.
      </p>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <article
          key={item.id}
          className="overflow-hidden rounded-xl border border-border-subtle bg-canvas"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image}
            alt={item.title}
            loading="lazy"
            className="aspect-[16/9] w-full object-cover"
          />
          <div className="p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wide text-brand">
                {item.category}
              </span>
              <span className="text-muted">{item.region}</span>
              {item.isLive && (
                <span className="inline-flex items-center gap-1 rounded bg-brand px-1.5 py-0.5 font-bold uppercase text-white">
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" />
                  Live
                </span>
              )}
            </div>
            <h3 className="mt-2 text-base font-bold leading-snug text-heading">
              <Link href={item.href ?? "/"} className="hover:text-brand">
                {item.title}
              </Link>
            </h3>
            {item.excerpt && (
              <p className="mt-2 line-clamp-2 text-sm text-muted">
                {item.excerpt}
              </p>
            )}
            <p className="mt-3 text-xs text-muted">
              {item.authorName} · {item.publishedAt} · {item.readTimeMinutes}{" "}
              menit baca
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
