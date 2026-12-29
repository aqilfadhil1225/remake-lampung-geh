import { normalizeMediaUrl } from "@/lib/media";

export type AdSlotName =
  | "home_top"
  | "home_mid"
  | "sidebar"
  | "article_bottom";

const SLOT_LAYOUT: Record<
  AdSlotName,
  { wrapperClass: string; stageClass: string; imageClass: string }
> = {
  home_top: {
    wrapperClass: "w-full",
    stageClass: "sm:h-[190px] lg:h-[240px]",
    imageClass: "max-h-[160px] sm:h-full sm:max-h-full",
  },
  home_mid: {
    wrapperClass: "w-full",
    stageClass: "sm:h-[200px] lg:h-[260px]",
    imageClass: "max-h-[180px] sm:h-full sm:max-h-full",
  },
  sidebar: {
    wrapperClass: "w-full",
    stageClass: "sm:h-[250px] lg:h-[260px]",
    imageClass: "max-h-[240px] sm:h-full sm:max-h-full",
  },
  article_bottom: {
    wrapperClass: "w-full",
    stageClass: "sm:h-[180px] lg:h-[220px]",
    imageClass: "max-h-[160px] sm:h-full sm:max-h-full",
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
              className={`relative z-10 mx-auto w-auto max-w-full rounded-lg object-contain shadow-[0_8px_28px_rgba(0,0,0,0.22)] ${slotStyle.imageClass}`}
            />
            <span className="absolute left-1.5 top-1.5 z-20 rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm sm:left-2.5 sm:top-2.5 sm:px-2 sm:text-[10px]">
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
