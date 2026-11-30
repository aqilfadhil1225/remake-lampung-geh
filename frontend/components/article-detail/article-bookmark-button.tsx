"use client";

import { useMemo, useSyncExternalStore } from "react";

const BOOKMARKS_STORAGE_KEY = "lgn_bookmarks";
const defaultBookmarks = '["art-2"]';

const bookmarkListeners = new Set<() => void>();

function subscribeToBookmarks(listener: () => void) {
  bookmarkListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    bookmarkListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getBookmarkSnapshot() {
  return window.localStorage.getItem(BOOKMARKS_STORAGE_KEY) ?? defaultBookmarks;
}

function getServerBookmarkSnapshot() {
  return defaultBookmarks;
}

function saveBookmarks(ids: string[]) {
  window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(ids));
  bookmarkListeners.forEach((listener) => listener());
}

function parseBookmarks(snapshot: string): string[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (
      Array.isArray(parsed) &&
      parsed.every((value): value is string => typeof value === "string")
    ) {
      return parsed;
    }
  } catch (error) {
    console.error("Could not read saved Lampung Geh articles.", error);
  }
  return [];
}

export function ArticleBookmarkButton({ articleId }: { articleId: string }) {
  const bookmarkSnapshot = useSyncExternalStore(
    subscribeToBookmarks,
    getBookmarkSnapshot,
    getServerBookmarkSnapshot,
  );
  const bookmarks = useMemo(
    () => parseBookmarks(bookmarkSnapshot),
    [bookmarkSnapshot],
  );
  const saved = bookmarks.includes(articleId);

  function toggleBookmark() {
    saveBookmarks(
      saved
        ? bookmarks.filter((id) => id !== articleId)
        : [articleId, ...bookmarks],
    );
  }

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={
        saved ? "Hapus dari berita tersimpan" : "Simpan berita"
      }
      title={saved ? "Hapus dari daftar simpanan" : "Simpan Berita"}
      onClick={toggleBookmark}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
        saved
          ? "border-brand bg-brand/5 text-brand"
          : "border-border-subtle bg-surface text-muted hover:border-brand hover:text-brand"
      }`}
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2.1"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
        />
      </svg>
      {saved ? "Tersimpan" : "Simpan"}
    </button>
  );
}
