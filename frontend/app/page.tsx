import { Suspense } from "react";
import { NewsPortal } from "@/components/news-portal";
import { adaptHomeAndNavigation } from "@/lib/adapters/home";
import { getHomePayload, getNavigationPayload } from "@/lib/api/endpoints";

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
  try {
    const [home, navigation] = await Promise.all([
      getHomePayload(),
      getNavigationPayload(),
    ]);
    data = adaptHomeAndNavigation(home, navigation);
  } catch (error) {
    console.warn(
      "LampungGeh home API fetch failed; rendering fallback content.",
      error instanceof Error ? error.message : error,
    );
  }

  if (!data) {
    return <NewsPortal />;
  }
  return (
    <NewsPortal
      initialArticles={data.articles}
      initialCategories={data.categories}
      initialRegions={data.regions}
      initialDateLabel={data.dateLabel}
      initialNavigation={data.navigation}
    />
  );
}
