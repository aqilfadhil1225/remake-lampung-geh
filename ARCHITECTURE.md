# Arsitektur Sistem & Entity-Relationship Diagram (ERD) — Lampung Geh News

Dokumen ini menjelaskan arsitektur teknis, skema basis data aktual, alur data utama, peta kontrol keamanan OWASP Top 10, serta kontrak API dan strategi pengujian untuk platform portal berita **Lampung Geh News**.

---

## 1. Ringkasan Stack & Prinsip Desain

| Komponen | Teknologi & Versi | Peran Utama |
| --- | --- | --- |
| **Backend & CMS** | Laravel 12 (`^12.0`), PHP `>= 8.3`, Filament v3 (`^3.2`) | REST API `/api/v1`, panel redaksi (`Lampung Geh CMS` di `/admin`), autentikasi & RBAC (`spatie/laravel-permission`), manajemen media (`spatie/laravel-medialibrary`). |
| **Frontend Publik** | Next.js 16 (`16.4.6`) App Router, React 19 (`19.3.0`), TypeScript 5 | Rendering publik SSR + PPR (`cacheComponents: true`, `partialPrefetching: true`), sanitasi HTML (`sanitize-html`), dan Route Handlers proxy/revalidasi. |
| **Basis Data** | MySQL 8 (dengan fallback SQLite untuk pengujian cepat) | Penyimpanan relasional utama artikel, live report, kategori, tag, komentar, halaman statis, menu, media, dan RBAC. |
| **Dual-Mode Cache & Queue** | `database` (default dev / Windows Native non-Docker) & `redis` (WSL / Produksi) | Memisahkan driver lokal tanpa Redis (`CACHE_STORE=database`, `QUEUE_CONNECTION=database`, `SESSION_DRIVER=database`) dari mode produksi berbasis Redis. |
| **Kontrak API** | OpenAPI 3.1.0 (`contract/openapi.json`) + `openapi-typescript` | Single source of truth untuk endpoint publik v1 dan generate tipe TypeScript (`frontend/lib/api/schema.d.ts`). |

### Prinsip Desain Utama
1. **Decoupled Read/Write Boundary:** Browser pembaca hanya berkomunikasi dengan Next.js (`frontend/`). Permintaan tulis publik (komentar dan view counter) diproksi melalui Next.js Route Handlers (`/api/articles/[id]/comments` dan `/api/articles/[id]/view`) ke Laravel API dengan `X-API-Key` internal.
2. **Cache-First + Event-Driven Revalidation:** Halaman publik memanfaatkan Next.js `cacheComponents` & `partialPrefetching`. Setiap perubahan konten terbit di Filament CMS memicu Laravel Observer untuk menghapus cache API lokal dan mengirim job asinkron (`DispatchNextRevalidationJob`) ke `/api/revalidate` secara *timing-safe*.
3. **Fail-Closed Security:** Pengaturan keamanan seperti `TurnstileVerifier` (non-local), `DemoAuth::isEnabled()`, `trustProxies`, CSP `frame-ancestors 'none'`, dan `AllowedVideoUrl` menerapkan prinsip *fail-closed*.

---

## 2. Diagram Arsitektur Sistem

```mermaid
flowchart LR
    Reader["Pembaca / Browser"]

    subgraph NextJS["Frontend - Next.js 16 (Port 3000)"]
        SSR["App Router SSR / PPR<br/>(cacheComponents + partialPrefetching)"]
        RH_View["Route Handler<br/>POST /api/articles/[id]/view"]
        RH_Comment["Route Handler<br/>POST /api/articles/[id]/comments"]
        RH_Reval["Route Handler<br/>POST /api/revalidate"]
    end

    subgraph Laravel["Backend - Laravel 12 (Port 8000)"]
        Filament["Filament v3 Admin (/admin)<br/>RBAC: admin, editor, reporter"]
        ApiRead["REST API v1 Read<br/>(throttle: api-public-read 180/m)"]
        ApiWrite["REST API v1 Write<br/>(comment-submit 3/10m, article-view 20/m)"]
        Observers["Eloquent Observers<br/>(Article, MenuItem, Comment, dll.)"]
        Queue["Queue Worker<br/>(DispatchNextRevalidationJob)"]
    end

    subgraph Infra["Data & Storage"]
        MySQL[("MySQL 8<br/>(Konten, RBAC, Cache/Jobs/Sessions)")]
        Media["Media Storage<br/>(Spatie MediaLibrary / WebP)"]
        Turnstile["Cloudflare Turnstile<br/>Siteverify API"]
    end

    Reader -->|HTTPS / GET Halaman| SSR
    Reader -->|POST View| RH_View
    Reader -->|POST Komentar + Turnstile| RH_Comment

    SSR -->|"GET /api/v1/* (X-API-Key)"| ApiRead
    RH_View -->|"POST /api/v1/articles/{id}/view"| ApiWrite
    RH_Comment -->|"POST /api/v1/articles/{id}/comments"| ApiWrite

    ApiWrite -->|Verifikasi Token| Turnstile
    ApiRead <--> MySQL
    ApiWrite --> MySQL
    Filament <--> MySQL
    Filament --> Media
    Filament --> Observers
    Observers -->|Dispatch Job| Queue
    Queue -->|"POST /api/revalidate (X-Revalidate-Secret)"| RH_Reval
    RH_Reval -->|revalidateTag / revalidatePath| SSR
```

---

## 3. Entity-Relationship Diagram (ERD)

Seluruh entitas dan relasi di bawah ini diambil langsung dari 16 berkas migrasi di `backend/database/migrations/`.

```mermaid
erDiagram
    users {
        bigint id PK
        string name
        string username UK
        string email UK
        timestamp email_verified_at
        text bio
        string avatar_path
        boolean is_active
        string password
        timestamps created_at_updated_at
    }

    categories {
        bigint id PK
        bigint parent_id FK
        string name
        string slug UK
        text description
        int sort_order
        timestamps created_at_updated_at
    }

    articles {
        bigint id PK
        bigint category_id FK
        bigint author_id FK
        bigint editor_id FK
        string title
        string slug UK
        text excerpt
        longtext content
        enum type "standard | live_report"
        enum live_status "live | ended"
        enum region_scope "bandar_lampung | lampung | nasional"
        enum status "draft | in_review | revision_needed | scheduled | published | archived"
        text editor_note
        boolean is_headline
        boolean is_breaking
        boolean is_recommended
        boolean is_featured
        boolean is_sponsored
        string sponsor_name
        string featured_image_path
        string image_caption
        string image_credit
        string video_url
        tinyint reading_time_minutes
        bigint views_count
        timestamp published_at
        softDeletes deleted_at
    }

    tags {
        bigint id PK
        string name
        string slug UK
        enum type "region | topic"
        timestamps created_at_updated_at
    }

    article_tag {
        bigint article_id PK,FK
        bigint tag_id PK,FK
    }

    live_report_entries {
        bigint id PK
        bigint article_id FK
        bigint author_id FK
        string title
        text content
        string image_path
        timestamp published_at
        timestamps created_at_updated_at
    }

    live_report_assignees {
        bigint article_id PK,FK
        bigint user_id PK,FK
        timestamps created_at_updated_at
    }

    comments {
        bigint id PK
        bigint article_id FK
        bigint parent_id FK
        string guest_name
        string guest_email
        string guest_website
        text content
        enum status "pending | approved | spam | trash"
        string ip_address
        string user_agent
        timestamps created_at_updated_at
    }

    pages {
        bigint id PK
        string title
        string slug UK
        longtext content
        timestamps created_at_updated_at
    }

    menu_items {
        bigint id PK
        string location
        bigint parent_id FK
        string label
        string type
        bigint category_id FK
        bigint tag_id FK
        bigint page_id FK
        string custom_url
        string icon
        boolean open_in_new_tab
        smallint sort_order
        boolean is_active
    }

    media {
        bigint id PK
        string model_type
        bigint model_id
        uuid uuid UK
        string collection_name
        string name
        string file_name
        string mime_type
        string disk
        string conversions_disk
        bigint size
        json manipulations
        json custom_properties
        json generated_conversions
        json responsive_images
    }

    roles {
        bigint id PK
        string name
        string guard_name
    }

    permissions {
        bigint id PK
        string name
        string guard_name
    }

    model_has_roles {
        bigint role_id PK,FK
        string model_type PK
        bigint model_id PK
    }

    model_has_permissions {
        bigint permission_id PK,FK
        string model_type PK
        bigint model_id PK
    }

    role_has_permissions {
        bigint permission_id PK,FK
        bigint role_id PK,FK
    }

    personal_access_tokens {
        bigint id PK
        string tokenable_type
        bigint tokenable_id
        text name
        string token UK
        text abilities
        timestamp last_used_at
        timestamp expires_at
    }

    sessions {
        string id PK
        bigint user_id FK
        string ip_address
        text user_agent
        longtext payload
        int last_activity
    }

    cache {
        string key PK
        mediumtext value
        bigint expiration
    }

    cache_locks {
        string key PK
        string owner
        bigint expiration
    }

    jobs {
        bigint id PK
        string queue
        longtext payload
        smallint attempts
        int reserved_at
        int available_at
        int created_at
    }

    job_batches {
        string id PK
        string name
        int total_jobs
        int pending_jobs
        int failed_jobs
    }

    failed_jobs {
        bigint id PK
        string uuid UK
        string connection
        string queue
        longtext payload
        longtext exception
        timestamp failed_at
    }

    users ||--o{ articles : "author_id (menulis)"
    users ||--o{ articles : "editor_id (menyunting)"
    categories ||--o{ categories : "parent_id (hierarki)"
    categories ||--o{ articles : "category_id"
    articles ||--o{ article_tag : "M:N"
    tags ||--o{ article_tag : "M:N"
    articles ||--o{ live_report_entries : "article_id"
    users ||--o{ live_report_entries : "author_id"
    articles ||--o{ live_report_assignees : "M:N"
    users ||--o{ live_report_assignees : "M:N"
    articles ||--o{ comments : "article_id"
    comments ||--o{ comments : "parent_id (balasan 2 level)"
    menu_items ||--o{ menu_items : "parent_id"
    categories ||--o{ menu_items : "category_id"
    tags ||--o{ menu_items : "tag_id"
    pages ||--o{ menu_items : "page_id"
    roles ||--o{ role_has_permissions : "M:N"
    permissions ||--o{ role_has_permissions : "M:N"
    roles ||--o{ model_has_roles : "model_morph"
    permissions ||--o{ model_has_permissions : "model_morph"
    users ||--o{ sessions : "user_id"
```

> **Catatan Infrastruktur:** Tabel `password_reset_tokens` (PK: `email`) juga dibuat pada migrasi awal `users`. Tabel `media` menggunakan relasi polimorfik (`model_type`, `model_id`) dari Spatie MediaLibrary.

---

## 4. Diagram Alur Utama

### 4.1. Publish / Update Artikel & Live Cache Revalidation

```mermaid
sequenceDiagram
    actor Redaksi as Editor / Admin (Filament CMS)
    participant Observer as ArticleObserver / MenuItemObserver
    participant Cache as Laravel Cache (DB / Redis)
    participant Queue as Queue Worker (DispatchNextRevalidationJob)
    participant NextReval as Next.js POST /api/revalidate
    participant NextCache as Next.js Cache (Tags & Paths)

    Redaksi->>Observer: Simpan perubahan artikel (status = published / archived)
    Observer->>Observer: Catat audit log (SecurityAuditLogger)
    Observer->>Cache: flushPublicApiCaches() (api:v1:home, sidebar, navigation)
    Observer->>Queue: DispatchNextRevalidationJob::dispatch(event, paths, tags)
    Note over Queue: Retry 3x dengan backoff [2s, 5s]
    Queue->>NextReval: POST /api/revalidate + Header X-Revalidate-Secret
    NextReval->>NextReval: Validasi secret dengan timingSafeEqual() & whitelist event
    NextReval->>NextCache: revalidatePath(paths) & revalidateTag(tags, { expire: 0 })
    NextReval-->>Queue: 200 OK { revalidated: true }
```

### 4.2. Komentar Publik & Moderasi

```mermaid
sequenceDiagram
    actor Reader as Pembaca (Browser)
    participant NextProxy as Next.js POST /api/articles/[id]/comments
    participant LaravelAPI as Laravel POST /api/v1/articles/{id}/comments
    participant Turnstile as Cloudflare Turnstile API
    participant DB as MySQL (comments)
    actor Moderator as Editor (Filament CMS)
    participant CommentObs as CommentObserver

    Reader->>NextProxy: Kirim komentar (guest_name, content, turnstile_token, hp_field="")
    NextProxy->>NextProxy: Validasi ID, Content-Type JSON, ukuran <= 8KB, whitelist field
    NextProxy->>LaravelAPI: Forward POST + Header X-API-Key
    LaravelAPI->>LaravelAPI: Rate limiter comment-submit (3 req / 10 menit / IP)
    LaravelAPI->>LaravelAPI: Cek honeypot (hp_field max:0) & validasi payload
    LaravelAPI->>Turnstile: Verifikasi turnstile_token
    Turnstile-->>LaravelAPI: success = true
    LaravelAPI->>LaravelAPI: Sanitasi strip_tags(content) & cek kedalaman parent_id
    LaravelAPI->>DB: Simpan komentar dengan status = "pending"
    LaravelAPI-->>NextProxy: 201 Created
    NextProxy-->>Reader: Komentar menunggu moderasi redaksi

    Moderator->>DB: Ubah status komentar menjadi "approved" di Filament
    DB->>CommentObs: Event saved(Comment)
    CommentObs->>CommentObs: Catat audit log (comment.moderated)
    CommentObs->>NextProxy: DispatchNextRevalidationJob (comment.approved -> /api/revalidate)
    Note over Reader,NextProxy: Komentar kini tampil di Halaman Detail Artikel
```

---

## 5. Peta Kontrol Keamanan OWASP Top 10 (A01–A10)

| Kode OWASP | Kategori | Implementasi Aktual di Repository |
| --- | --- | --- |
| **A01** | Broken Access Control | Policy per model di [ArticlePolicy.php](file:///home/diva/projects/LampungGeh/backend/app/Policies/ArticlePolicy.php), [CategoryPolicy.php](file:///home/diva/projects/LampungGeh/backend/app/Policies/CategoryPolicy.php), [CommentPolicy.php](file:///home/diva/projects/LampungGeh/backend/app/Policies/CommentPolicy.php), [UserPolicy.php](file:///home/diva/projects/LampungGeh/backend/app/Policies/UserPolicy.php), dll.; RBAC Spatie (`roles`, `permissions`); demo login terkunci non-produksi (*fail-closed*) di [DemoAuth.php](file:///home/diva/projects/LampungGeh/backend/app/Support/DemoAuth.php). |
| **A02** | Cryptographic Failures | Perbandingan secret *timing-safe* (`timingSafeEqual` di [route.ts](file:///home/diva/projects/LampungGeh/frontend/app/api/revalidate/route.ts), `hash_equals` di [AppServiceProvider.php](file:///home/diva/projects/LampungGeh/backend/app/Providers/AppServiceProvider.php)); header HSTS (`Strict-Transport-Security`) aktif di produksi via [SecurityHeadersMiddleware.php](file:///home/diva/projects/LampungGeh/backend/app/Http/Middleware/SecurityHeadersMiddleware.php) dan [next.config.ts](file:///home/diva/projects/LampungGeh/frontend/next.config.ts). |
| **A03** | Injection (XSS & SQLi) | Sanitasi HTML artikel berbasis whitelist tag/atribut di [sanitize-html.ts](file:///home/diva/projects/LampungGeh/frontend/lib/security/sanitize-html.ts); `strip_tags()` komentar di [CommentController.php](file:///home/diva/projects/LampungGeh/backend/app/Http/Controllers/Api/V1/CommentController.php); query terparameter Eloquent ORM; CSP enforce di [next.config.ts](file:///home/diva/projects/LampungGeh/frontend/next.config.ts). |
| **A04** | Insecure Design | Pemisahan *rate limiter bucket* (`api-public-read`, `comment-submit`, `article-view`) di [AppServiceProvider.php](file:///home/diva/projects/LampungGeh/backend/app/Providers/AppServiceProvider.php); proteksi bot berlapis (Cloudflare Turnstile via [TurnstileVerifier.php](file:///home/diva/projects/LampungGeh/backend/app/Services/TurnstileVerifier.php) + honeypot `hp_field` di [StoreCommentRequest.php](file:///home/diva/projects/LampungGeh/backend/app/Http/Requests/Api/V1/StoreCommentRequest.php)); moderasi komentar default `pending`. |
| **A05** | Security Misconfiguration | Security headers global (`X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, hapus `X-Powered-By`) di [SecurityHeadersMiddleware.php](file:///home/diva/projects/LampungGeh/backend/app/Http/Middleware/SecurityHeadersMiddleware.php) dan [next.config.ts](file:///home/diva/projects/LampungGeh/frontend/next.config.ts); `trustProxies` dibatasi hanya `127.0.0.1` dan `::1` di [bootstrap/app.php](file:///home/diva/projects/LampungGeh/backend/bootstrap/app.php). |
| **A06** | Vulnerable and Outdated Components | Penguncian versi dependency via `composer.lock` / `package-lock.json`, `platform.php: 8.3.0` di [composer.json](file:///home/diva/projects/LampungGeh/backend/composer.json), serta verifikasi build & audit di pipeline CI. |
| **A07** | Identification and Authentication Failures | Kebijakan password kuat (`min(12)->mixedCase()->letters()->numbers()`) di [AppServiceProvider.php](file:///home/diva/projects/LampungGeh/backend/app/Providers/AppServiceProvider.php); throttle `30,1` pada `/admin/demo-login` di [web.php](file:///home/diva/projects/LampungGeh/backend/routes/web.php); token API internal `X-API-Key` di [client.ts](file:///home/diva/projects/LampungGeh/frontend/lib/api/client.ts). |
| **A08** | Software and Data Integrity Failures | Validasi ketat payload JSON (ukuran maksimal, whitelist field, tipe data, normalisasi path tanpa `..`) pada [revalidate/route.ts](file:///home/diva/projects/LampungGeh/frontend/app/api/revalidate/route.ts) dan [comments/route.ts](file:///home/diva/projects/LampungGeh/frontend/app/api/articles/%5Bid%5D/comments/route.ts); kontrak OpenAPI di [openapi.json](file:///home/diva/projects/LampungGeh/contract/openapi.json). |
| **A09** | Security Logging and Monitoring Failures | Pencatatan event keamanan terstruktur (login, perubahan role, transisi status artikel, penolakan Turnstile/honeypot, moderasi komentar) dengan redaksi key sensitif otomatis melalui [SecurityAuditLogger.php](file:///home/diva/projects/LampungGeh/backend/app/Support/SecurityAuditLogger.php). |
| **A10** | Server-Side Request Forgery (SSRF) | Validasi URL video eksternal hanya mengizinkan `https://`, menolak IP literal, `localhost`, `.local`, `.internal`, kredensial URL, dan membatasi ke whitelist host video resmi di [AllowedVideoUrl.php](file:///home/diva/projects/LampungGeh/backend/app/Rules/AllowedVideoUrl.php). |

---

## 6. Peta Endpoint API v1 & Strategi Testing/CI

### 6.1. Peta Endpoint (`contract/openapi.json` & `backend/routes/api.php`)

| Method | Path | Deskripsi | Rate Limiter / Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/home` | Data halaman utama (headline, breaking, latest, recommended) | `api-public-read` |
| `GET` | `/api/v1/sidebar` | Widget sidebar (terpopuler, komentar terbaru) | `api-public-read` |
| `GET` | `/api/v1/navigation` | Struktur menu navigasi aktif | `api-public-read` |
| `GET` | `/api/v1/articles` | Daftar artikel dengan filter kategori, tag, pencarian, paginasi | `api-public-read` |
| `GET` | `/api/v1/articles/{year}/{month}/{day}/{slug}` | Detail artikel beserta live report & komentar disetujui | `api-public-read` |
| `POST` | `/api/v1/articles/{id}/comments` | Kirim komentar publik (status awal `pending`) | `comment-submit` (3/10m/IP) |
| `POST` | `/api/v1/articles/{id}/view` | Catat kunjungan artikel (*view counter*) | `article-view` (20/m/IP+ID) |
| `GET` | `/api/v1/categories` | Daftar kategori hierarkis | `api-public-read` |
| `GET` | `/api/v1/tags` | Daftar tag topik dan wilayah | `api-public-read` |
| `GET` | `/api/v1/authors/{username}` | Profil penulis beserta daftar artikel | `api-public-read` |
| `GET` | `/api/v1/pages/{slug}` | Konten halaman statis | `api-public-read` |
| `GET` | `/api/v1/sitemap/news` | Data sitemap berita untuk SEO | `api-public-read` |
| `POST` | `/api/revalidate` *(Next.js)* | Trigger revalidasi cache Next.js dari Laravel queue | Header `X-Revalidate-Secret` |
| `GET` | `/api/media/[...path]` *(Next.js)* | Proxy media same-origin ke `/storage/*` backend (anti-SSRF/path-traversal, validasi MIME gambar, `X-Content-Type-Options: nosniff`) | Same-origin / Public |

### 6.2. Piramida Pengujian & Strategi CI

1. **Backend Unit & Feature Tests (PHPUnit):**
   - Dijalankan melalui `cd backend && composer test` (`php artisan test`).
   - Mencakup pengujian policy RBAC, validasi security headers, SSRF `AllowedVideoUrl`, observer & revalidation job, serta endpoint API v1.
2. **Contract Fuzzing (Schemathesis):**
   - Memvalidasi kesesuaian implementasi Laravel API `/api/v1` terhadap spesifikasi `contract/openapi.json`.
3. **Frontend Static Analysis & Build (ESLint + TypeScript + Next.js Build):**
   - `npm run lint`, `npx tsc --noEmit`, dan `npm run build` di `frontend/`.
4. **End-to-End Tests (Playwright):**
   - Dijalankan via `cd frontend && npm run test:e2e` dengan 4 skenario di `frontend/e2e/`:
     - `01-homepage-and-navigation.spec.ts`
     - `02-article-detail-bookmark-comments.spec.ts`
     - `03-admin-demo-rbac.spec.ts`
     - `04-seo-endpoints.spec.ts`
5. **Continuous Integration (GitHub Actions):**
   - Pipeline CI (`.github/workflows/ci.yml`) dirancang untuk menjalankan verifikasi backend (PHPUnit + Pint/static check), kontrak OpenAPI (Schemathesis), static check & build frontend, serta suite Playwright E2E secara otomatis pada setiap *push* dan *pull request*.
