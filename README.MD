# remake-lampung-geh

Lampung Geh News — portal berita digital (Laravel 12 API + Filament CMS + Next.js 16 frontend).

## Quick Start (3 Langkah, Lintas OS, Tanpa Docker)

Berjalan langsung di **Windows**, **macOS**, dan **Linux/WSL2** dengan default **SQLite zero-config**:

```bash
npm run doctor   # 1. Cek PHP (>=8.2), ekstensi, Composer, Node (>=20), port, & .env
npm run setup    # 2. Buat .env, sinkronkan secret, install deps, migrate + seed, build asset
npm run dev      # 3. Jalankan API (:8000), Queue Worker, & Next.js (:3000) dalam 1 terminal
```

Setelah `npm run dev` berjalan:
- **Frontend:** `http://127.0.0.1:3000`
- **Admin Panel (Filament):** `http://127.0.0.1:8000/admin/login` (tersedia 3 tombol quick-login `Admin`, `Editor`, `Reporter` saat `APP_ENV=local` & `DEMO_QUICK_LOGIN=true`)

Setelah `git pull` di kemudian hari, jalankan:
```bash
npm run sync
```

## Dokumentasi Utama

- **Setup lengkap & troubleshooting:** [SETUP.md](SETUP.md) — panduan Windows, macOS, dan Linux/WSL2, alur `npm run sync`, cara switch SQLite ↔ MySQL 8, quick-login RBAC, serta solusi error umum.
- **Arsitektur & ERD:** [ARCHITECTURE.md](ARCHITECTURE.md) — ringkasan stack, diagram arsitektur sistem, ERD lengkap, sequence diagram revalidasi & komentar, peta kontrol OWASP Top 10 (A01–A10), peta endpoint API v1, dan strategi testing.

## Struktur Direktori

- **Backend:** `backend/` — Laravel 12 + Filament admin (`/admin`), PHP >= 8.2 (disarankan 8.3), default SQLite (MySQL 8 tersedia).
- **Frontend:** `frontend/` — Next.js 16 App Router dengan `cacheComponents`, `partialPrefetching`, dan CSP enforce. Type API digenerate dari `contract/openapi.json`.
- **Root scripts:** `scripts/` — otomasi lintas OS (`doctor.mjs`, `setup.mjs`, `sync.mjs`, `dev.mjs`).
- **API contract:** `contract/openapi.json`.

## Testing & CI

- **Backend tests (PHPUnit):** `cd backend && php artisan test` (default SQLite)
- **Frontend lint & E2E tests (Playwright):**
  ```bash
  cd frontend
  npm run lint
  npm run test:e2e
  ```
- **CI Workflow (`.github/workflows/ci.yml`):** Menjalankan pipeline verifikasi otomatis meliputi unit/feature test backend (PHPUnit + MySQL 8), validasi kontrak OpenAPI (Schemathesis), static check & build frontend (ESLint, TypeScript, Next.js build), serta pengujian end-to-end Playwright (`frontend/e2e/`).
