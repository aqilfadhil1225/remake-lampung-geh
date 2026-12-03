# remake-lampung-geh

Lampung Geh News — portal berita digital (Laravel API + Next.js frontend).

- **Setup lokal:** lihat [SETUP.md](SETUP.md) — prerequisites, Path A (Windows Native / Laragon / Herd / XAMPP) & Path B (WSL Ubuntu), 1-command `composer run dev:doctor` / `dev:setup`, menjalankan 3 proses (API :8000, queue worker, Next.js :3000), demo quick-login RBAC, dan tabel troubleshooting.
- **Backend:** `backend/` — Laravel 12 + Filament admin (`/admin`), PHP >= 8.3, MySQL 8 (SQLite fallback tersedia).
- **Frontend:** `frontend/` — Next.js 16 App Router dengan `cacheComponents`, `partialPrefetching`, dan CSP enforce. Type API digenerate dari `contract/openapi.json`.
- **API contract:** `contract/openapi.json`.
