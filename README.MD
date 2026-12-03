# remake-lampung-geh

Lampung Geh News — portal berita digital (Laravel 12 API + Filament CMS + Next.js 16 frontend).

## Dokumentasi Utama

- **Setup lokal:** [SETUP.md](SETUP.md) — prerequisites, Path A (Windows Native / Laragon / Herd / XAMPP) & Path B (WSL Ubuntu), 1-command `composer run dev:doctor` / `dev:setup`, menjalankan 3 proses (API `:8000`, queue worker, Next.js `:3000`), demo quick-login RBAC, dan tabel troubleshooting.
- **Arsitektur & ERD:** [ARCHITECTURE.md](ARCHITECTURE.md) — ringkasan stack, diagram arsitektur sistem, ERD lengkap 16 migrasi, sequence diagram revalidasi & komentar, peta kontrol OWASP Top 10 (A01–A10), peta endpoint API v1, dan strategi testing.

## Struktur Direktori

- **Backend:** `backend/` — Laravel 12 + Filament admin (`/admin`), PHP >= 8.3, MySQL 8 (SQLite fallback tersedia).
- **Frontend:** `frontend/` — Next.js 16 App Router dengan `cacheComponents`, `partialPrefetching`, dan CSP enforce. Type API digenerate dari `contract/openapi.json`.
- **API contract:** `contract/openapi.json`.

## Testing & CI

- **Backend tests (PHPUnit):** `cd backend && composer test`
- **Frontend lint & E2E tests (Playwright):**
  ```bash
  cd frontend
  npm run lint
  npm run test:e2e
  ```
- **CI Workflow (`.github/workflows/ci.yml`):** Menjalankan pipeline verifikasi otomatis meliputi unit/feature test backend (PHPUnit), validasi kontrak OpenAPI (Schemathesis), static check & build frontend (ESLint, TypeScript, Next.js build), serta pengujian end-to-end Playwright (`frontend/e2e/`).
