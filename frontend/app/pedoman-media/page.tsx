import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStaticPage } from "@/lib/api/endpoints";
import { adaptStaticPage } from "@/lib/adapters/static-page";
import { StaticPageView } from "@/components/static-page/static-page-view";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPage("pedoman-media");
  if (!page) {
    notFound();
  }
  return {
    title: page.title,
    description: `${page.title} — Lampung Geh.`,
  };
}

export default function PedomanMediaPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center text-muted sm:px-6">
          Memuat halaman…
        </main>
      }
    >
      <PedomanMediaContent />
    </Suspense>
  );
}

async function PedomanMediaContent() {
  const page = await getStaticPage("pedoman-media");
  if (!page) {
    notFound();
  }
  return <StaticPageView page={adaptStaticPage(page)} />;
}
