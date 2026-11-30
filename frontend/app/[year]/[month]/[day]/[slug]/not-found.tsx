import Link from "next/link";

export default function ArticleNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-24 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-brand">
        404
      </p>
      <h1 className="mt-3 font-serif text-3xl font-extrabold text-heading sm:text-4xl">
        Artikel Tidak Ditemukan
      </h1>
      <p className="mt-4 text-body">
        Maaf, artikel yang Anda cari tidak tersedia atau mungkin sudah dihapus.
        Silakan kembali ke beranda untuk membaca berita Lampung terkini.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center rounded-lg bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-brand-dark"
      >
        Kembali ke Beranda
      </Link>
    </main>
  );
}
