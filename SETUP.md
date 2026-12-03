# Lampung Geh — Local Development Setup

Panduan menyiapkan stack Lampung Geh News secara lokal: **Laravel API** (`backend/`, PHP) + **Next.js frontend** (`frontend/`) + **MySQL 8**.

## Prerequisites

| Tool | Versi | Keterangan |
| --- | --- | --- |
| PHP | **>= 8.3** | Wajib — `composer.json` mematok `platform.php: 8.3.0`. Ekstensi: `intl`, `gd`, `exif`, `zip`, `pdo_mysql`, `fileinfo` |
| Composer | terbaru | Untuk install dependency backend |
| Node.js | 20+ | Untuk frontend Next.js |
| MySQL | 8.x | Database `lampunggeh` (bisa diganti SQLite untuk testing cepat) |
| Redis | opsional | Hanya untuk production / VPS — dev default memakai driver `database` |

> **Tanpa Redis?** Tidak masalah. `.env.example` backend sudah default ke
> `CACHE_STORE=database`, `QUEUE_CONNECTION=database`, `SESSION_DRIVER=database`.
> Redis hanya perlu jika Anda ingin switch ke `redis` di server produksi.

---

## Path A — Windows Native (Laragon / Herd / XAMPP)

 Cocok jika Anda ingin menjalankan semuanya di Windows tanpa WSL.

1. Install **Laragon** (disarankan), **Laravel Herd**, atau **XAMPP**.
   - Pastikan PHP yang aktif >= 8.3 dan ekstensi di atas aktif
     (Laragon: *Menu → PHP → php.ini*).
2. Start MySQL dari panel Laragon/XAMPP, buat database `lampunggeh`
   (atau biarkan `dev:setup` memakai default `.env.example`).
3. Di `backend/`:

   ```bat
   composer install
   composer run dev:doctor
   composer run dev:setup
   ```

   `dev:setup` akan: copy `.env`, generate `APP_KEY`, jalankan migrasi +
   seeder (60 artikel contoh, kategori, menu, halaman statis), dan membuat
   symlink `public/storage`.

4. Di `frontend/`:

   ```bat
   npm ci
   copy .env.example .env.local
   npm run dev
   ```

5. Buka `http://localhost:3000` (frontend) dan `http://localhost:8000`
   (API / Filament admin di `/admin`).

---

## Path B — WSL Ubuntu

 Cocok untuk environment yang mirip Linux/produksi. Redis opsional.

```bash
# 1. Pastikan PHP 8.3+ CLI tersedia di WSL
php -v

# 2. Backend
cd backend
composer install
composer run dev:doctor   # cek php, ekstensi, .env, DB, storage link
composer run dev:setup    # idempotent: .env, APP_KEY, migrate+seed, storage link

# 3. Frontend
cd ../frontend
npm ci
cp .env.example .env.local
npm run dev
```

Opsional — aktifkan Redis bila diinginkan:

```bash
sudo apt install redis-server
sudo service redis-server start
```

Lalu di `backend/.env` set `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis`,
`SESSION_DRIVER=redis` dan `php artisan config:clear`.

---

## 1-Command Setup

Di `backend/` (setelah `composer install`):

```bash
composer run dev:doctor   # hanya cek prerequisites, exit 1 jika gagal
composer run dev:setup    # perbaiki otomatis yang bisa diperbaiki
```

Di `frontend/`:

```bash
npm ci
cp .env.example .env.local   # Windows: copy .env.example .env.local
```

Nilai `INTERNAL_API_KEY` dan `NEXT_REVALIDATE_SECRET` di
`frontend/.env.example` sudah diisi default **LOCAL DEV ONLY** yang cocok
dengan `backend/.env.example` — tidak perlu diubah untuk dev lokal.

---

## Menjalankan 3 Proses

Stack membutuhkan tiga proses berjalan bersamaan:

| Proses | Perintah | Port |
| --- | --- | --- |
| Laravel API | `cd backend && php artisan serve` | `8000` |
| Queue Worker | `cd backend && php artisan queue:listen` (atau `queue:work`) | — |
| Next.js | `cd frontend && npm run dev` | `3000` |

Catatan:

- `queue:listen` lebih ringan untuk dev; `queue:work` lebih cepat untuk
  volume tinggi. Keduanya memproses job `database` queue (notifikasi,
  revalidate webhook, dll).
- Queue worker **wajib** agar artikel baru memicu revalidation ke
  frontend (`NEXT_REVALIDATE_*` di backend).
- Frontend membaca API via `API_BASE_URL` (server-side) dan media via
  `NEXT_PUBLIC_MEDIA_ORIGIN`.

---

## Demo Quick Login (RBAC Testing)

Untuk mencoba login cepat sebagai role berbeda di halaman Filament
(`http://localhost:8000/admin`):

1. Di `backend/.env` set:

   ```env
   DEMO_QUICK_LOGIN=true
   ```

2. `php artisan config:clear`
3. Login page admin akan menampilkan tombol quick-login per role.

> **PERINGATAN:** Jangan pernah set `DEMO_QUICK_LOGIN=true` di production.
> `DemoAuth` juga menolak berjalan saat `APP_ENV=production`, tapi tetap
> jangan andalkan itu — selalu `false` di environment publik.

---

## Troubleshooting

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| `dev:doctor` FAIL `extension: intl/gd/... is NOT loaded` | Ekstensi PHP belum aktif (umum di Windows) | Tambah `extension=intl`, `extension=gd`, dll ke `php.ini` (Laragon: *Menu → PHP → php.ini*; XAMPP: `C:\xampp\php\php.ini`; WSL: `/etc/php/8.3/cli/php.ini`), restart PHP, ulangi doctor |
| `dev:setup` gagal membuat `public/storage` — error **1314** (`A required privilege is not held by the client`) | Windows non-admin tidak boleh membuat symlink | Jalankan terminal **as Administrator**, atau di Laragon aktifkan *Terminal → run as administrator*; alternatif: `php artisan storage:link` dari shell admin |
| `Class "Redis" not found` / koneksi Redis ditolak | Redis client/server tidak jalan | Dev default memakai `database` driver — pastikan `CACHE_STORE`/`QUEUE_CONNECTION`/`SESSION_DRIVER` tidak diubah ke `redis` kecuali Redis benar-benar berjalan |
| File `.env` / script error aneh setelah copy dari Windows | **CRLF line endings** | Simpan `.env` dengan LF: `dos2unix backend/.env` atau di editor set *Files: LF*. Git: `git config core.autocrlf input` |
| `419 Page Expired` / session error di balik Tailscale / reverse proxy | `trustProxies` hanya trusts `127.0.0.1`, `::1` | Akses via `localhost`/`127.0.0.1`, atau tambahkan IP proxy Anda ke `trustProxies(at: [...])` di `backend/bootstrap/app.php` — **jangan** pakai `'*'` (bisa spoof `X-Forwarded-For` untuk bypass rate limit) |
| Frontend 500 / gambar tidak muncul | `NEXT_PUBLIC_MEDIA_ORIGIN` kosong/salah | Set `NEXT_PUBLIC_MEDIA_ORIGIN=http://127.0.0.1:8000` di `frontend/.env.local` lalu restart `next dev` |
| Artikel tidak muncul di frontend | Backend belum migrate/seed atau queue worker mati | `php artisan migrate --seed` (sudah di `dev:setup`), pastikan `php artisan serve` jalan, cek `storage/logs/laravel.log` |
| `npm audit` / install lambat | Registry issue | `npm ci` (bukan `npm install`) untuk install deterministik dari lockfile |

---

## Struktur Proyek

```
LampungGeh/
├── backend/    # Laravel 12 API + Filament admin (/admin)
├── frontend/   # Next.js 16 (App Router, cacheComponents)
├── contract/   # openapi.json (sumber generate types frontend)
└── scripts/    # helper tooling
```

Selengkapnya lihat `README.MD` dan `frontend/AGENTS.md`.
