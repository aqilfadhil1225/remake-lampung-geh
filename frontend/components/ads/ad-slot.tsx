import { normalizeMediaUrl } from "@/lib/media";

export type AdSlotName =
  | "home_top"
  | "home_mid"
  | "sidebar"
  | "article_bottom";

const SLOT_LAYOUT: Record<
  AdSlotName,
  { wrapperClass: string; stageClass: string }
> = {
  home_top: {
    wrapperClass: "w-full",
    stageClass: "h-[120px] sm:h-[160px] lg:h-[200px]",
  },
  home_mid: {
    wrapperClass: "w-full",
    stageClass: "h-[130px] sm:h-[175px] lg:h-[220px]",
  },
  sidebar: {
    wrapperClass: "mx-auto w-full max-w-[380px] lg:max-w-full",
    stageClass: "h-[220px] sm:h-[250px] lg:h-[260px]",
  },
  article_bottom: {
    wrapperClass: "w-full",
    stageClass: "h-[120px] sm:h-[155px] lg:h-[190px]",
  },
};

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

  const slotStyle = SLOT_LAYOUT[slot];

  return (
    <div className={`space-y-4 ${className}`.trim()} aria-label="Ruang Iklan">
      {matching.map((ad) => {
        const src = normalizeMediaUrl(ad.image_url);
        const alt = ad.alt_text || ad.title;

        const bannerContent = (
          <div
            className={`relative w-full overflow-hidden rounded-lg bg-heading/5 ${slotStyle.stageClass}`}
          >
            {/* Ambient blurred backdrop so non-wide images never leave flat gray bars */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-80 blur-xl brightness-90"
            />
            {/* Crisp uncropped foreground ad */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              loading="lazy"
              className="relative z-10 mx-auto h-full w-full object-contain"
            />
            <span className="absolute left-2.5 top-2.5 z-20 rounded bg-black/55 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              Iklan
            </span>
          </div>
        );

        return (
          <div
            key={ad.id}
            className={`${slotStyle.wrapperClass} overflow-hidden rounded-xl border border-border-subtle bg-surface p-1.5 shadow-sm`}
          >
            {isSafeTargetUrl(ad.target_url) ? (
              <a
                href={ad.target_url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="block transition-opacity hover:opacity-95"
              >
                {bannerContent}
              </a>
            ) : (
              bannerContent
            )}
          </div>
        );
      })}
    </div>
  );
}
