import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStaticPage } from "@/lib/api/endpoints";
import { adaptStaticPage } from "@/lib/adapters/static-page";
import { StaticPageView } from "@/components/static-page/static-page-view";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPage("redaksi");
  if (!page) {
    notFound();
  }
  return {
    title: page.title,
    description: `Profil ${page.title} — Lampung Geh.`,
  };
}

export default function RedaksiPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center text-muted sm:px-6">
          Memuat halaman…
        </main>
      }
    >
      <RedaksiContent />
    </Suspense>
  );
}

async function RedaksiContent() {
  const page = await getStaticPage("redaksi");
  if (!page) {
    notFound();
  }
  return <StaticPageView page={adaptStaticPage(page)} />;
}
