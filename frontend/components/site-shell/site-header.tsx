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
    "flex items-center gap-1 px-3 py-2 text-sm font-bold uppercase tracking-wide text-heading transition-colors hover:text-brand";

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

export function SiteHeader({ navigation }: { navigation: AdaptedNavigation }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-canvas">
      {navigation.ecosystemLinks.length > 0 && (
        <div className="border-b border-border-subtle bg-surface">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5 text-xs text-muted sm:px-6">
            <span className="font-semibold uppercase tracking-wide text-heading">
              Ekosistem:
            </span>
            {navigation.ecosystemLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="font-serif text-2xl font-black tracking-tight text-heading"
        >
          Lampung<span className="text-brand">Geh</span>
        </Link>

        <nav aria-label="Navigasi utama" className="flex flex-wrap items-center">
          {navigation.headerMenus.map((node) => (
            <HeaderMenuItem key={node.id ?? node.label} node={node} />
          ))}
        </nav>

        <form
          action="/search"
          method="GET"
          role="search"
          className="ml-auto flex items-center"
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
            className="w-40 rounded-l-md border border-border-subtle bg-surface px-3 py-1.5 text-sm text-heading placeholder:text-muted focus:border-brand focus:outline-none sm:w-56"
          />
          <button
            type="submit"
            className="rounded-r-md border border-l-0 border-border-subtle bg-brand px-3 py-1.5 text-sm font-bold text-white hover:bg-brand-dark"
          >
            Cari
          </button>
        </form>
      </div>
    </header>
  );
}
