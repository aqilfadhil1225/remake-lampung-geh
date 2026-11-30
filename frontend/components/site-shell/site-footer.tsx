import Link from "next/link";
import type { AdaptedNavigation, NavMenuNode } from "@/lib/adapters/navigation";

function FooterMenuColumn({ nodes }: { nodes: NavMenuNode[] }) {
  return (
    <ul className="space-y-2">
      {nodes.map((node) => (
        <li key={node.id ?? node.label}>
          {node.url ? (
            <Link
              href={node.url}
              target={node.openInNewTab ? "_blank" : undefined}
              rel={node.openInNewTab ? "noopener noreferrer" : undefined}
              className="text-sm text-body hover:text-brand"
            >
              {node.label}
            </Link>
          ) : (
            <span className="text-sm font-semibold text-heading">
              {node.label}
            </span>
          )}
          {node.children.length > 0 && (
            <ul className="mt-1.5 space-y-1.5 border-l border-border-subtle pl-3">
              {node.children.map((child) => (
                <li key={child.id ?? child.label}>
                  {child.url ? (
                    <Link
                      href={child.url}
                      target={child.openInNewTab ? "_blank" : undefined}
                      rel={
                        child.openInNewTab ? "noopener noreferrer" : undefined
                      }
                      className="text-xs text-muted hover:text-brand"
                    >
                      {child.label}
                    </Link>
                  ) : (
                    <span className="text-xs text-muted">{child.label}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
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
    <footer className="mt-12 border-t border-border-subtle bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="font-serif text-xl font-black text-heading">
            Lampung<span className="text-brand">Geh</span>
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            Media siber independen yang menyajikan berita terkini, jernih, dan
            terpercaya dari 15 kabupaten/kota di Provinsi Lampung.
          </p>
          {socials.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-body hover:text-brand"
                >
                  {social.label}
                </a>
              ))}
            </div>
          )}
        </div>
        {navigation.footerMenus.map((node) => (
          <FooterMenuColumn key={node.id ?? node.label} nodes={[node]} />
        ))}
      </div>
      <div className="border-t border-border-subtle">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-muted sm:px-6">
          © 2026 Lampung Geh. Seluruh hak cipta dilindungi undang-undang.
        </div>
      </div>
    </footer>
  );
}
