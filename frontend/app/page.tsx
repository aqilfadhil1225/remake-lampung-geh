import { Suspense } from "react";
import { NewsPortal } from "@/components/news-portal";
import { adaptHomeAndNavigation } from "@/lib/adapters/home";
import {
  getAds,
  getHomePayload,
  getNavigationPayload,
  type Advertisement,
} from "@/lib/api/endpoints";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center text-sm text-muted">
          Memuat berita Lampung terkini…
        </main>
      }
    >
      <LiveHomePortal />
    </Suspense>
  );
}

async function LiveHomePortal() {
  let data: ReturnType<typeof adaptHomeAndNavigation> | null = null;
  let ads: Advertisement[] = [];
  try {
    const [home, navigation, fetchedAds] = await Promise.all([
      getHomePayload(),
      getNavigationPayload(),
      getAds().catch(() => [] as Advertisement[]),
    ]);
    data = adaptHomeAndNavigation(home, navigation);
    ads = fetchedAds;
  } catch (error) {
    console.warn(
      "LampungGeh home API fetch failed; rendering fallback content.",
      error instanceof Error ? error.message : error,
    );
  }

  if (!data) {
    return <NewsPortal initialAds={ads} />;
  }
  return (
    <NewsPortal
      initialArticles={data.articles}
      initialCategories={data.categories}
      initialRegions={data.regions}
      initialDateLabel={data.dateLabel}
      initialNavigation={data.navigation}
      initialAds={ads}
    />
  );
}
