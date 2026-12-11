# Lampung Geh — Panduan Setup Lokal Lintas OS (Tanpa Docker)

Panduan menjalankan stack Lampung Geh News (**Laravel 12 API + Filament CMS** di `backend/` dan **Next.js 16** di `frontend/`) di **Windows**, **macOS**, dan **Linux/WSL2** tanpa Docker.

Default dev lokal menggunakan **SQLite (zero-config)** dengan WAL mode otomatis, sehingga tidak perlu menginstall atau menyalakan MySQL/Redis terlebih dahulu.

---

## 1. Prerequisites

| Tool | Versi Minimal | Keterangan |
| --- | --- | --- |
| PHP | **>= 8.2** (disarankan 8.3) | Ekstensi wajib: `gd` (dengan dukungan WebP), `intl`, `pdo_sqlite`, `pdo_mysql`, `fileinfo`, `mbstring`, `zip` |
| Composer | terbaru | Package manager PHP |
| Node.js | **>= 20** | Untuk root scripts & frontend Next.js |
| MySQL 8 / Redis | opsional | Hanya jika ingin switch dari SQLite/file/database driver |

### Instalasi Prerequisite per OS

- **Windows (Native):**
  - Install **Laragon** (disarankan) atau **Laravel Herd**, serta **Node.js 20+ LTS**.
  - Pastikan folder `php` dan `composer` terdaftar di `PATH` (atau gunakan Terminal bawaan Laragon/Herd).
  - Aktifkan ekstensi PHP di `php.ini` (*Laragon: Menu → PHP → php.ini*): pastikan `extension=gd`, `extension=intl`, `extension=pdo_sqlite`, `extension=pdo_mysql`, `extension=fileinfo`, `extension=mbstring`, `extension=zip` tidak diberi tanda `;`.
- **macOS:**
  ```bash
  brew install php@8.3 composer node@20
  ```
- **Linux / WSL2 (Ubuntu/Debian):**
  ```bash
  sudo apt update
  sudo apt install -y php8.3-cli php8.3-gd php8.3-intl php8.3-sqlite3 php8.3-mysql php8.3-mbstring php8.3-xml php8.3-zip composer nodejs npm
  ```

---

## 2. Quick Start Pasca-`git clone`

Jalankan dari **root repository** (`LampungGeh/`):

```bash
npm run doctor   # Cek seluruh syarat wajib & opsional QA
npm run setup    # Setup idempoten (.env, key, deps, SQLite, migrate+seed, storage link, Vite build)
npm run dev      # Jalankan [API], [QUEUE], dan [WEB] sekaligus dalam 1 terminal
```

### Apa yang dilakukan `npm run setup`?
1. Menyalin `backend/.env.example` → `backend/.env` dan `frontend/.env.example` → `frontend/.env.local` **hanya jika belum ada** (aman jika sudah punya konfigurasi MySQL sendiri).
2. Menyamakan `NEXT_REVALIDATE_SECRET` antara backend dan frontend, serta mengisi `DEV_SAMPLE_PASSWORD` lokal jika masih kosong.
3. Menjalankan `composer install` (`backend/`) dan `npm install`/`ci` (`backend/` & `frontend/`).
4. Menggenerate `APP_KEY` jika kosong, membuat `backend/database/database.sqlite` jika `DB_CONNECTION=sqlite`, lalu menjalankan `migrate --force`, seeder dasar, dan `DevSampleSeeder`.
5. Membuat symlink `backend/public/storage` (otomatis mencoba fallback `mklink /J` junction di Windows bila symlink ditolak).
6. Menjalankan `npm --prefix backend run build`.

---

## 3. Alur Harian & Pasca-`git pull`

Setiap kali menarik perubahan terbaru dari Git:

```bash
git pull
npm run sync
```

`npm run sync` akan memperbarui dependency (`composer install`, `npm install`), menjalankan migrasi baru (`migrate --force`), membersihkan cache (`optimize:clear`), dan membangun ulang asset Vite backend.

Untuk menyalakan server development:

```bash
npm run dev
```

Tiga proses akan berjalan bersamaan dalam 1 terminal dengan prefix log:
- `[API]  ` → `http://127.0.0.1:8000` (Laravel API + Filament CMS)
- `[QUEUE]` → `php artisan queue:work --tries=3` (memproses upload media & revalidasi frontend)
- `[WEB]  ` → `http://127.0.0.1:3000` (Next.js frontend)

Tekan `Ctrl+C` untuk menghentikan seluruh tree proses dengan bersih.

---

## 4. Quick-Login Admin Panel (`/admin/login`)

Buka **`http://127.0.0.1:8000/admin/login`** di browser.

Saat `APP_ENV=local` (atau `testing`) **dan** `DEMO_QUICK_LOGIN=true` di `backend/.env`, tiga tombol quick-login akan tampil di bawah form login:
- **Login sebagai Admin** (`admin@lampunggehnews.local`)
- **Login sebagai Editor** (`editor@lampunggehnews.local`)
- **Login sebagai Reporter** (`reporter@lampunggehnews.local`)

> **Keamanan (Guard 2 Lapis):** Fitur quick-login otomatis mati (tombol tidak dirender & endpoint `POST /admin/demo-login` mengembalikan `HTTP 404`) jika `APP_ENV` bukan `local`/`testing` **atau** `DEMO_QUICK_LOGIN` bukan `true`. Jangan pernah mengaktifkan `DEMO_QUICK_LOGIN=true` di server production.

---

## 5. Switch SQLite ↔ MySQL 8

Secara default `backend/.env.example` memakai SQLite (`DB_CONNECTION=sqlite`). Untuk beralih ke **MySQL 8**:

1. Pastikan MySQL 8 berjalan dan buat database `lampunggeh`.
2. Edit `backend/.env`:
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=lampunggeh
   DB_USERNAME=root
   DB_PASSWORD=
   ```
   *(Beri tanda `#` pada `DB_CONNECTION=sqlite` dan `DB_DATABASE=database/database.sqlite`.)*
3. Jalankan migrasi & seeder ulang:
   ```bash
   php backend/artisan config:clear
   php backend/artisan migrate --seed --force
   php backend/artisan db:seed --class=DevSampleSeeder --force
   ```

Untuk kembali ke SQLite, cukup kembalikan `DB_CONNECTION=sqlite` dan `DB_DATABASE=database/database.sqlite`, lalu jalankan `php backend/artisan config:clear`.

---

## 6. Troubleshooting Umum

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| `npm run doctor` gagal ekstensi PHP (`gd`, `intl`, `pdo_sqlite`, dll) | Ekstensi belum diaktifkan di `php.ini` | Buka `php.ini` (`php --ini`), hapus `;` di depan `extension=...`, restart terminal/Laragon, lalu ulangi `npm run doctor` |
| `storage:link` gagal di Windows (error **1314** *A required privilege is not held by the client*) | User Windows non-admin tidak diizinkan membuat symlink | `npm run setup` otomatis mencoba `mklink /J` junction; jika tetap gagal, buka terminal **Run as Administrator** lalu jalankan `php backend/artisan storage:link` |
| Login admin gagal / `419 Page Expired` / loop redirect | Mencampur `localhost` dan `127.0.0.1`, atau `SESSION_SECURE_COOKIE=true` di HTTP lokal | Selalu akses lewat **`http://127.0.0.1:8000/admin`** dan **`http://127.0.0.1:3000`**, serta pastikan `SESSION_SECURE_COOKIE=false` di `backend/.env` |
| Error `Akun demo untuk role '...' belum tersedia` | `DevSampleSeeder` belum dijalankan | Isi `DEV_SAMPLE_PASSWORD` di `backend/.env` lalu jalankan `php backend/artisan db:seed --class=DevSampleSeeder` (atau jalankan `npm run setup`) |
| Port `8000` atau `3000` sudah terpakai | Ada proses Laravel/Next.js lama yang masih berjalan | Hentikan proses lama (`taskkill` di Windows atau `lsof -ti :8000 \| xargs kill` di macOS/Linux) |
| Line ending error pada script setelah clone di Windows | Git mengonversi LF ke CRLF | Repo sudah menyertakan `.gitattributes` (`eol=lf`). Jika file terlanjur CRLF, jalankan `git add --renormalize .` atau `git checkout -- .` |
