import Image from "next/image";
import Link from "next/link";
import type { AdaptedNavigation, NavMenuNode } from "@/lib/adapters/navigation";

function footerHref(node: NavMenuNode): string | null {
  if (!node.url) return null;
  if (/^https?:\/\/(www\.)?lampuung\.com\/redaksi\/?$/i.test(node.url)) {
    return "/redaksi";
  }
  if (node.url.startsWith("/") && !node.url.startsWith("//")) {
    const trimmed = node.url.replace(/\/+$/, "");
    return trimmed.length > 0 ? trimmed : "/";
  }
  return node.url;
}

function FooterMenuList({ nodes }: { nodes: NavMenuNode[] }) {
  return (
    <ul className="space-y-2 text-sm font-semibold text-body">
      {nodes.map((node) => {
        const href = footerHref(node);
        const external = href !== null && /^https?:\/\//.test(href);
        return (
          <li key={node.id ?? node.label}>
            {href ? (
              <Link
                href={href}
                target={external || node.openInNewTab ? "_blank" : undefined}
                rel={
                  external || node.openInNewTab
                    ? "noopener noreferrer"
                    : undefined
                }
                className="transition hover:text-brand"
              >
                {node.label}
              </Link>
            ) : (
              <span className="text-heading">{node.label}</span>
            )}
            {node.children.length > 0 && (
              <ul className="mt-1.5 space-y-1.5 border-l border-border-subtle pl-3">
                {node.children.map((child) => {
                  const childHref = footerHref(child);
                  const childExternal =
                    childHref !== null && /^https?:\/\//.test(childHref);
                  return (
                    <li key={child.id ?? child.label}>
                      {childHref ? (
                        <Link
                          href={childHref}
                          target={
                            childExternal || child.openInNewTab
                              ? "_blank"
                              : undefined
                          }
                          rel={
                            childExternal || child.openInNewTab
                              ? "noopener noreferrer"
                              : undefined
                          }
                          className="text-xs text-muted transition hover:text-brand"
                        >
                          {child.label}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted">
                          {child.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function SiteFooter({ navigation }: { navigation: AdaptedNavigation }) {
  const socials = [
    { label: "Instagram", url: navigation.socialLinks.instagram },
    { label: "Facebook", url: navigation.socialLinks.facebook },
    { label: "X", url: navigation.socialLinks.x },
  ].filter((item): item is { label: string; url: string } => Boolean(item.url));

  return (
    <footer className="mt-12 border-t-[3px] border-brand bg-surface">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="space-y-4 md:col-span-4">
          <Link href="/" aria-label="Lampung Geh News — Beranda">
            <Image
              alt="Lampung Geh News"
              className="h-auto w-[200px]"
              height={90}
              src="/logo-lampung-geh-news.png"
              width={443}
            />
          </Link>
          <p className="text-sm leading-relaxed text-body">
            <strong>Berita Terkini dan Terpercaya seputar Lampung!</strong>{" "}
            Menyajikan liputan jernih, cepat, dan mendalam dari 15
            Kabupaten/Kota di Provinsi Lampung tanpa gangguan iklan.
          </p>
          {socials.length > 0 && (
            <div className="flex items-center gap-2.5 pt-1">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-xs font-bold text-heading transition hover:bg-brand hover:text-white"
                >
                  {social.label}
                </a>
              ))}
            </div>
          )}
        </div>

        {navigation.regionTags.length > 0 && (
          <div className="md:col-span-5">
            <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-heading">
              Daerah — 15 Kabupaten/Kota Lampung
            </h2>
            <div className="flex flex-wrap gap-2">
              {navigation.regionTags.map((tag) => (
                <Link
                  key={tag.url}
                  href={tag.url}
                  className="rounded-lg border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs font-bold text-heading transition hover:bg-accent hover:text-white"
                >
                  {tag.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-6 md:col-span-3">
          {navigation.footerMenus.length > 0 && (
            <nav aria-label="Menu footer">
              <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-heading">
                Menu
              </h2>
              <FooterMenuList nodes={navigation.footerMenus} />
            </nav>
          )}
          {navigation.ecosystemLinks.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-heading">
                Ekosistem Lampung Geh
              </h2>
              <ul className="space-y-2 text-sm font-semibold text-body">
                {navigation.ecosystemLinks.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition hover:text-brand"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border-subtle bg-surface-elevated">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-[13px] text-body sm:flex-row sm:px-6">
          <p className="font-semibold">
            © 2021–2026 PT Lampung Geh Helau. Hak Cipta Dilindungi
            Undang-Undang.
          </p>
          <p className="text-xs text-muted">
            Ad-Free Local Journalism • Bandar Lampung, Indonesia
          </p>
        </div>
      </div>
    </footer>
  );
}
