"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

const TURNSTILE_SCRIPT_ID = "cf-turnstile-api-script";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const DEV_TURNSTILE_TOKEN = "dev-local-bypass";

type TurnstileRenderOptions = {
  sitekey: string;
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: TurnstileRenderOptions,
      ) => string;
      reset: (widgetId?: string) => void;
      remove?: (widgetId: string) => void;
    };
  }
}

type FieldErrors = Record<string, string[]>;

function flattenFieldErrors(errors: FieldErrors | undefined): string[] {
  if (!errors) return [];
  const messages: string[] = [];
  for (const [field, list] of Object.entries(errors)) {
    if (Array.isArray(list)) {
      for (const message of list) {
        messages.push(`${field}: ${message}`);
      }
    }
  }
  return messages;
}

export function ArticleCommentForm({
  articleId,
  parentId = null,
  replyName = null,
  onCancelReply,
}: {
  articleId: string;
  parentId?: number | null;
  replyName?: string | null;
  onCancelReply?: () => void;
}) {
  const siteKey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const turnstileEnabled = siteKey.length > 0;

  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestWebsite, setGuestWebsite] = useState("");
  const [content, setContent] = useState("");
  const [hpField, setHpField] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  const widgetContainerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!turnstileEnabled) return;

    let cancelled = false;

    const renderWidget = () => {
      if (
        cancelled ||
        !widgetContainerRef.current ||
        !window.turnstile ||
        widgetIdRef.current !== null
      ) {
        return;
      }
      widgetIdRef.current = window.turnstile.render(
        widgetContainerRef.current,
        {
          sitekey: siteKey,
          callback: (token) => setTurnstileToken(token),
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": () => setTurnstileToken(""),
        },
      );
    };

    if (window.turnstile) {
      renderWidget();
      return () => {
        cancelled = true;
      };
    }

    let script = document.getElementById(
      TURNSTILE_SCRIPT_ID,
    ) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = TURNSTILE_SCRIPT_ID;
      script.src = TURNSTILE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", renderWidget);

    return () => {
      cancelled = true;
      script?.removeEventListener("load", renderWidget);
    };
  }, [turnstileEnabled, siteKey]);

  function resetTurnstile() {
    setTurnstileToken("");
    if (widgetIdRef.current !== null && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSuccessMessage("");
    setErrorMessage("");
    setFieldErrors([]);

    if (turnstileEnabled && turnstileToken.length === 0) {
      setErrorMessage(
        "Mohon selesaikan verifikasi keamanan (Cloudflare Turnstile) terlebih dahulu.",
      );
      return;
    }

    const website = guestWebsite.trim();
    const payload: Record<string, unknown> = {
      guest_name: guestName.trim(),
      guest_email: guestEmail.trim(),
      content: content.trim(),
      turnstile_token: turnstileEnabled
        ? turnstileToken
        : DEV_TURNSTILE_TOKEN,
      hp_field: hpField,
    };
    if (parentId !== null) {
      payload.parent_id = parentId;
    }
    if (website.length > 0) {
      payload.guest_website = website;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/articles/${articleId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        message?: string;
        errors?: FieldErrors;
      } | null;

      if (response.status === 201) {
        setSuccessMessage(
          data?.message ??
            "Komentar Anda telah terkirim dan sedang menunggu moderasi redaksi.",
        );
        setGuestName("");
        setGuestEmail("");
        setGuestWebsite("");
        setContent("");
        setHpField("");
        resetTurnstile();
        return;
      }

      if (response.status === 422) {
        const errors = flattenFieldErrors(data?.errors);
        setFieldErrors(errors);
        setErrorMessage(
          data?.message ??
            "Data komentar tidak valid. Periksa kembali isian Anda.",
        );
        resetTurnstile();
        return;
      }

      if (response.status === 429) {
        setErrorMessage(
          data?.message ??
            "Terlalu banyak komentar dalam waktu singkat. Silakan coba lagi nanti.",
        );
        resetTurnstile();
        return;
      }

      setErrorMessage(
        data?.message ??
          "Komentar gagal dikirim. Silakan coba lagi beberapa saat lagi.",
      );
      resetTurnstile();
    } catch {
      setErrorMessage(
        "Komentar gagal dikirim. Periksa koneksi Anda dan coba lagi.",
      );
      resetTurnstile();
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-border-subtle bg-canvas px-3 py-2 text-sm text-heading placeholder:text-muted focus:border-brand focus:outline-none";
  const labelClass =
    "mb-1 block text-xs font-bold uppercase tracking-wide text-muted";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 rounded-xl border border-border-subtle bg-surface p-4"
    >
      <h3 className="text-sm font-extrabold text-heading">
        {replyName
          ? `Membalas ${replyName}`
          : "Tinggalkan Komentar"}
      </h3>
      {replyName && onCancelReply && (
        <button
          type="button"
          onClick={onCancelReply}
          className="mt-1 text-xs font-semibold text-brand hover:underline"
        >
          Batal membalas
        </button>
      )}

      {!turnstileEnabled && (
        <p className="mt-2 rounded-lg border border-dashed border-border-subtle bg-canvas px-3 py-2 text-xs text-muted">
          Mode pengembangan lokal: verifikasi Cloudflare Turnstile belum
          dikonfigurasi (NEXT_PUBLIC_TURNSTILE_SITE_KEY kosong), sehingga
          komentar dikirim tanpa token Turnstile.
        </p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`comment-name-${articleId}`} className={labelClass}>
            Nama
          </label>
          <input
            id={`comment-name-${articleId}`}
            type="text"
            required
            maxLength={80}
            value={guestName}
            onChange={(event) => setGuestName(event.target.value)}
            className={inputClass}
            placeholder="Nama Anda"
          />
        </div>
        <div>
          <label htmlFor={`comment-email-${articleId}`} className={labelClass}>
            Email
          </label>
          <input
            id={`comment-email-${articleId}`}
            type="email"
            required
            maxLength={120}
            value={guestEmail}
            onChange={(event) => setGuestEmail(event.target.value)}
            className={inputClass}
            placeholder="email@anda.com"
          />
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor={`comment-website-${articleId}`} className={labelClass}>
          Website (opsional)
        </label>
        <input
          id={`comment-website-${articleId}`}
          type="url"
          maxLength={200}
          value={guestWebsite}
          onChange={(event) => setGuestWebsite(event.target.value)}
          className={inputClass}
          placeholder="https://"
        />
      </div>

      <div className="mt-3">
        <label htmlFor={`comment-content-${articleId}`} className={labelClass}>
          Komentar
        </label>
        <textarea
          id={`comment-content-${articleId}`}
          required
          minLength={3}
          maxLength={2000}
          rows={4}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className={inputClass}
          placeholder="Tulis komentar Anda…"
        />
      </div>

      <input
        type="text"
        name="hp_field"
        value={hpField}
        onChange={(event) => setHpField(event.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden opacity-0"
      />

      {turnstileEnabled && (
        <div ref={widgetContainerRef} className="mt-3" />
      )}

      {fieldErrors.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-red-600">
          {fieldErrors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      {errorMessage && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          {successMessage}
        </p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Mengirim…" : "Kirim Komentar"}
        </button>
        <p className="text-xs text-muted">
          Komentar baru akan ditampilkan setelah disetujui redaksi.
        </p>
      </div>
    </form>
  );
}
