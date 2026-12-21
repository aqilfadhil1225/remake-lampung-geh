import { normalizeMediaUrl } from "@/lib/media";

export type AdSlotName =
  | "home_top"
  | "home_mid"
  | "sidebar"
  | "article_bottom";

export interface AdvertisementItem {
  id: number;
  title: string;
  slot: AdSlotName | string;
  image_url: string;
  target_url?: string | null;
  alt_text?: string | null;
  starts_at?: string | null;
  expires_at?: string | null;
  sort_order: number;
}

function isSafeTargetUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

export function AdSlot({
  slot,
  ads,
  className = "",
}: {
  slot: AdSlotName;
  ads?: AdvertisementItem[];
  className?: string;
}) {
  if (!ads || ads.length === 0) {
    return null;
  }

  const now = Date.now();
  const matching = ads.filter((ad) => {
    if (ad.slot !== slot) return false;
    if (ad.starts_at && Date.parse(ad.starts_at) > now) return false;
    if (ad.expires_at && Date.parse(ad.expires_at) <= now) return false;
    return true;
  });

  if (matching.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-4 ${className}`.trim()} aria-label="Ruang Iklan">
      {matching.map((ad) => {
        const src = normalizeMediaUrl(ad.image_url);
        const alt = ad.alt_text || ad.title;

        const imageElement = (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            loading="lazy"
            className="w-full rounded-lg object-cover"
          />
        );

        return (
          <div
            key={ad.id}
            className="overflow-hidden rounded-xl border border-border-subtle bg-surface p-2"
          >
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Iklan
              </span>
            </div>
            {isSafeTargetUrl(ad.target_url) ? (
              <a
                href={ad.target_url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="block transition-opacity hover:opacity-95"
              >
                {imageElement}
              </a>
            ) : (
              imageElement
            )}
          </div>
        );
      })}
    </div>
  );
}
