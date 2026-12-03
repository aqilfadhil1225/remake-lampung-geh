import Image from "next/image";
import Link from "next/link";
import type { AdaptedNavigation, NavMenuNode } from "@/lib/adapters/navigation";

function linkTargetProps(openInNewTab: boolean) {
  return openInNewTab
    ? ({ target: "_blank", rel: "noopener noreferrer" } as const)
    : ({} as const);
}

function MenuLink({ node }: { node: NavMenuNode }) {
  const className =
    "block px-4 py-2 text-sm font-medium text-body hover:bg-surface hover:text-brand";
  if (!node.url) {
    return <span className={className}>{node.label}</span>;
  }
  const external = /^https?:\/\//.test(node.url);
  return (
    <Link
      href={node.url}
      className={className}
      {...(external ? linkTargetProps(node.openInNewTab) : {})}
    >
      {node.label}
    </Link>
  );
}

function HeaderMenuItem({ node }: { node: NavMenuNode }) {
  const hasChildren = node.children.length > 0;
  const labelClass =
    "flex items-center gap-1 whitespace-nowrap px-2.5 py-2 text-[13px] font-bold uppercase tracking-wide text-heading transition-colors hover:text-brand";

  if (!hasChildren) {
    if (!node.url) {
      return <span className={labelClass}>{node.label}</span>;
    }
    const external = /^https?:\/\//.test(node.url);
    return (
      <Link
        href={node.url}
        className={labelClass}
        {...(external ? linkTargetProps(node.openInNewTab) : {})}
      >
        {node.label}
      </Link>
    );
  }

  return (
    <div className="group relative">
      {node.url ? (
        <Link
          href={node.url}
          className={labelClass}
          {...(/^https?:\/\//.test(node.url)
            ? linkTargetProps(node.openInNewTab)
            : {})}
        >
          {node.label}
          <span aria-hidden="true" className="text-[10px]">
            ▾
          </span>
        </Link>
      ) : (
        <button
          type="button"
          className={labelClass}
          aria-haspopup="true"
        >
          {node.label}
          <span aria-hidden="true" className="text-[10px]">
            ▾
          </span>
        </button>
      )}
      <div className="invisible absolute left-0 top-full z-50 min-w-48 rounded-lg border border-border-subtle bg-canvas py-1 opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        {node.children.map((child) => (
          <MenuLink key={child.id ?? child.label} node={child} />
        ))}
      </div>
    </div>
  );
}

function MobileMenu({ navigation }: { navigation: AdaptedNavigation }) {
  return (
    <details className="relative shrink-0 lg:hidden">
      <summary
        aria-label="Buka menu navigasi"
        className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-heading transition hover:bg-surface [&::-webkit-details-marker]:hidden"
      >
        <svg
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 6h16M4 12h16M4 18h12"
          />
        </svg>
      </summary>
      <nav
        aria-label="Navigasi utama seluler"
        className="absolute right-0 top-full z-50 mt-1 max-h-[70vh] w-60 overflow-y-auto rounded-lg border border-border-subtle bg-canvas py-1 shadow-lg"
      >
        {navigation.headerMenus.map((node) => (
          <div key={node.id ?? node.label}>
            {node.url ? (
              <Link
                href={node.url}
                target={node.openInNewTab ? "_blank" : undefined}
                rel={node.openInNewTab ? "noopener noreferrer" : undefined}
                className="block px-4 py-2 text-sm font-bold uppercase tracking-wide text-heading hover:bg-surface hover:text-brand"
              >
                {node.label}
              </Link>
            ) : (
              <span className="block px-4 py-2 text-sm font-bold uppercase tracking-wide text-heading">
                {node.label}
              </span>
            )}
            {node.children.length > 0 && (
              <div className="border-t border-border-subtle/60 pb-1">
                {node.children.map((child) => (
                  <MenuLink key={child.id ?? child.label} node={child} />
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </details>
  );
}

export function SiteHeader({ navigation }: { navigation: AdaptedNavigation }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-canvas">
      {navigation.ecosystemLinks.length > 0 && (
        <div className="border-b border-border-subtle bg-surface">
          <div className="mx-auto flex w-full max-w-7xl flex-nowrap items-center gap-x-4 overflow-x-auto px-4 py-1.5 text-xs text-muted sm:px-6">
            <span className="shrink-0 font-semibold uppercase tracking-wide text-heading">
              Ekosistem:
            </span>
            {navigation.ecosystemLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 hover:text-brand"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-7xl flex-nowrap items-center gap-3 px-4 py-2.5 sm:gap-4 sm:px-6">
        <Link
          href="/"
          aria-label="Lampung Geh News — Beranda"
          className="shrink-0"
        >
          <Image
            alt="Lampung Geh News"
            className="h-auto w-[140px] sm:w-[190px]"
            height={90}
            src="/logo-lampung-geh-news.png"
            width={443}
          />
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto lg:flex"
        >
          {navigation.headerMenus.map((node) => (
            <HeaderMenuItem key={node.id ?? node.label} node={node} />
          ))}
        </nav>

        <MobileMenu navigation={navigation} />

        <form
          action="/search"
          method="GET"
          role="search"
          className="ml-auto flex shrink-0 items-center lg:ml-0"
        >
          <label htmlFor="site-search" className="sr-only">
            Cari berita
          </label>
          <input
            id="site-search"
            type="search"
            name="q"
            placeholder="Cari berita…"
            maxLength={120}
            className="w-24 rounded-l-md border border-border-subtle bg-surface px-3 py-1.5 text-sm text-heading placeholder:text-muted focus:border-brand focus:outline-none sm:w-44"
          />
          <button
            type="submit"
            aria-label="Cari"
            className="rounded-r-md border border-l-0 border-border-subtle bg-brand px-3 py-1.5 text-sm font-bold text-white hover:bg-brand-dark"
          >
            <span className="hidden sm:inline">Cari</span>
            <span aria-hidden="true" className="sm:hidden">
              ›
            </span>
          </button>
        </form>
      </div>
    </header>
  );
}
