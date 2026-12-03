import type { components } from "@/lib/api/schema";
import type { NavigationPayload } from "@/lib/api/endpoints";

type MenuItemNode = components["schemas"]["MenuItemNode"];
type EcosystemLinkItem = NavigationPayload["ecosystem_links"][number];
type RegionTag = NavigationPayload["region_tags"][number];

export type NavMenuNode = {
  id: number | null;
  label: string;
  url: string | null;
  openInNewTab: boolean;
  icon: string | null;
  children: NavMenuNode[];
};

export type EcosystemLink = {
  label: string;
  url: string;
};

export type RegionTagLink = {
  label: string;
  url: string;
};

export type SocialLinks = {
  instagram: string | null;
  facebook: string | null;
  x: string | null;
};

export type AdaptedNavigation = {
  headerMenus: NavMenuNode[];
  footerMenus: NavMenuNode[];
  ecosystemLinks: EcosystemLink[];
  regionTags: RegionTagLink[];
  socialLinks: SocialLinks;
};

export function sanitizeNavUrl(
  url: string | null | undefined,
): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed.length === 0) return null;
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  ) {
    return trimmed;
  }
  return null;
}

function adaptMenuNode(node: MenuItemNode): NavMenuNode | null {
  if (typeof node !== "object" || node === null) return null;
  const label = typeof node.label === "string" ? node.label.trim() : "";
  if (label.length === 0) return null;
  const children = Array.isArray(node.children)
    ? node.children
        .map(adaptMenuNode)
        .filter((child): child is NavMenuNode => child !== null)
    : [];
  return {
    id: typeof node.id === "number" ? node.id : null,
    label,
    url: sanitizeNavUrl(node.url),
    openInNewTab: node.open_in_new_tab === true,
    icon: typeof node.icon === "string" ? node.icon : null,
    children,
  };
}

function adaptMenuNodes(nodes: unknown): NavMenuNode[] {
  if (!Array.isArray(nodes)) return [];
  return nodes
    .map(adaptMenuNode)
    .filter((node): node is NavMenuNode => node !== null);
}

function adaptEcosystemLinks(links: unknown): EcosystemLink[] {
  if (!Array.isArray(links)) return [];
  const adapted: EcosystemLink[] = [];
  for (const item of links as EcosystemLinkItem[]) {
    if (typeof item !== "object" || item === null) continue;
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const url = sanitizeNavUrl(item.url);
    if (label.length === 0 || url === null) continue;
    adapted.push({ label, url });
  }
  return adapted;
}

function adaptRegionTags(tags: unknown): RegionTagLink[] {
  if (!Array.isArray(tags)) return [];
  const adapted: RegionTagLink[] = [];
  for (const item of tags as RegionTag[]) {
    if (typeof item !== "object" || item === null) continue;
    const label = typeof item.name === "string" ? item.name.trim() : "";
    if (label.length === 0) continue;
    const slug = typeof item.slug === "string" ? item.slug.trim() : "";
    const rawUrl =
      sanitizeNavUrl(item.url) ??
      (slug.length > 0 ? `/tag/${slug}` : null);
    const url =
      rawUrl !== null && rawUrl.startsWith("/")
        ? rawUrl.replace(/\/+$/, "") || "/"
        : rawUrl;
    if (url === null) continue;
    adapted.push({ label, url });
  }
  return adapted;
}

function adaptSocialLinks(social: unknown): SocialLinks {
  const source =
    typeof social === "object" && social !== null
      ? (social as Record<string, unknown>)
      : {};
  return {
    instagram: sanitizeNavUrl(
      typeof source.instagram === "string" ? source.instagram : null,
    ),
    facebook: sanitizeNavUrl(
      typeof source.facebook === "string" ? source.facebook : null,
    ),
    x: sanitizeNavUrl(typeof source.x === "string" ? source.x : null),
  };
}

export function adaptNavigation(
  navigation: NavigationPayload | null | undefined,
): AdaptedNavigation {
  const source =
    typeof navigation === "object" && navigation !== null
      ? navigation
      : ({} as NavigationPayload);
  return {
    headerMenus: adaptMenuNodes(source.header_menus),
    footerMenus: adaptMenuNodes(source.footer_menus),
    ecosystemLinks: adaptEcosystemLinks(source.ecosystem_links),
    regionTags: adaptRegionTags(source.region_tags),
    socialLinks: adaptSocialLinks(source.social_links),
  };
}
