<div class="lg-shell">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Red+Hat+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400&family=Roboto+Slab:wght@400;600;700&display=swap');

        .lg-shell {
            --color-canvas: #ffffff;
            --color-surface: #f3f3f3;
            --color-surface-elevated: #e4e4e4;
            --color-border-subtle: #d6d6d6;
            --color-brand: #f72210;
            --color-brand-dark: #d41909;
            --color-accent: #333289;
            --color-heading: #1a1a1a;
            --color-body: #333333;
            --color-muted: #525252;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            background-color: var(--color-surface);
            color: var(--color-body);
            font-family: 'Red Hat Display', system-ui, -apple-system, sans-serif;
            -webkit-font-smoothing: antialiased;
        }

        /* Top Ecosystem Bar (matches SiteHeader) */
        .lg-topbar {
            border-bottom: 1px solid var(--color-border-subtle);
            background-color: var(--color-surface);
        }

        .lg-topbar-inner {
            max-width: 80rem;
            margin: 0 auto;
            padding: 0.45rem 1rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
            font-size: 0.75rem;
            color: var(--color-muted);
        }

        @media (min-width: 640px) {
            .lg-topbar-inner {
                padding: 0.45rem 1.5rem;
            }
        }

        .lg-topbar-left {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            font-weight: 600;
        }

        .lg-topbar-label {
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--color-heading);
        }

        .lg-topbar-env {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            padding: 0.125rem 0.5rem;
            border-radius: 0.25rem;
            background-color: var(--color-accent);
            color: #ffffff;
            font-size: 0.6875rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.06em;
        }

        /* Main Header (matches SiteHeader) */
        .lg-header {
            position: sticky;
            top: 0;
            z-index: 40;
            border-bottom: 1px solid var(--color-border-subtle);
            background-color: var(--color-canvas);
        }

        .lg-header-inner {
            max-width: 80rem;
            margin: 0 auto;
            padding: 0.75rem 1rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
        }

        @media (min-width: 640px) {
            .lg-header-inner {
                padding: 0.75rem 1.5rem;
            }
        }

        .lg-logo-link {
            display: inline-flex;
            align-items: center;
            gap: 0.75rem;
            text-decoration: none;
        }

        .lg-logo-img {
            height: auto;
            width: 150px;
            display: block;
        }

        @media (min-width: 640px) {
            .lg-logo-img {
                width: 190px;
            }
        }

        .lg-header-actions {
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }

        .lg-portal-badge {
            display: none;
            align-items: center;
            gap: 0.4rem;
            padding: 0.35rem 0.75rem;
            border-radius: 0.375rem;
            background-color: #272727;
            color: #ffffff;
            font-size: 0.75rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.06em;
        }

        @media (min-width: 640px) {
            .lg-portal-badge {
                display: inline-flex;
            }
        }

        .lg-live-dot {
            width: 0.5rem;
            height: 0.5rem;
            border-radius: 9999px;
            background-color: var(--color-brand);
            animation: lgPulseRed 1.5s infinite ease-in-out;
        }

        @keyframes lgPulseRed {
            0%, 100% {
                transform: scale(1);
                opacity: 1;
            }
            50% {
                transform: scale(1.35);
                opacity: 0.45;
            }
        }

        .lg-home-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            padding: 0.45rem 0.875rem;
            border-radius: 0.375rem;
            border: 1.5px solid var(--color-heading);
            background-color: var(--color-canvas);
            color: var(--color-heading);
            font-size: 0.8125rem;
            font-weight: 800;
            text-decoration: none;
            transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
        }

        .lg-home-btn:hover {
            background-color: var(--color-brand-dark);
            border-color: var(--color-brand-dark);
            color: #ffffff;
        }

        /* Main Stage */
        .lg-main {
            flex: 1 1 auto;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 2rem 1rem;
        }

        @media (min-width: 640px) {
            .lg-main {
                padding: 3rem 1.5rem;
            }
        }

        .lg-grid-container {
            width: 100%;
            max-width: 64rem;
            display: grid;
            grid-template-columns: 1fr;
            background-color: var(--color-canvas);
            border: 1px solid var(--color-border-subtle);
            border-top: 4px solid var(--color-brand);
            border-radius: 0.75rem;
            overflow: hidden;
            box-shadow: 0 18px 40px -15px rgba(26, 26, 26, 0.14);
        }

        @media (min-width: 1024px) {
            .lg-grid-container {
                grid-template-columns: 1.05fr 1fr;
            }
        }

        /* Editorial Left Column (Frontend Accent #333289 + #272727 + #F72210) */
        .lg-editorial-panel {
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 2.25rem 2rem;
            background: linear-gradient(155deg, #272727 0%, #1d1c4f 55%, #333289 100%);
            color: #ffffff;
        }

        @media (min-width: 1024px) {
            .lg-editorial-panel {
                padding: 3rem;
            }
        }

        .lg-section-kicker {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            width: fit-content;
            padding: 0.3rem 0.7rem;
            border-radius: 0.25rem;
            background-color: var(--color-brand);
            color: #ffffff;
            font-size: 0.75rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            margin-bottom: 1.25rem;
        }

        .lg-editorial-title {
            font-family: 'Roboto Slab', Georgia, serif;
            font-size: 1.875rem;
            font-weight: 700;
            line-height: 1.22;
            color: #ffffff;
            margin: 0 0 1rem;
        }

        @media (min-width: 1024px) {
            .lg-editorial-title {
                font-size: 2.25rem;
            }
        }

        .lg-editorial-desc {
            font-size: 0.95rem;
            line-height: 1.65;
            color: #f3f3f3;
            margin: 0 0 2rem;
        }

        .lg-editorial-list {
            display: grid;
            gap: 0.875rem;
            margin: 0;
            padding: 0;
            list-style: none;
        }

        .lg-editorial-item {
            display: flex;
            align-items: flex-start;
            gap: 0.75rem;
            padding: 0.875rem 1rem;
            border-radius: 0.5rem;
            background-color: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .lg-editorial-bullet {
            flex-shrink: 0;
            margin-top: 0.35rem;
            width: 0.5rem;
            height: 0.5rem;
            border-radius: 9999px;
            background-color: #facc15;
        }

        .lg-editorial-item strong {
            display: block;
            font-size: 0.875rem;
            font-weight: 800;
            color: #ffffff;
            margin-bottom: 0.15rem;
        }

        .lg-editorial-item span {
            display: block;
            font-size: 0.8125rem;
            line-height: 1.45;
            color: #e4e4e7;
        }

        .lg-editorial-meta {
            margin-top: 2rem;
            padding-top: 1.25rem;
            border-top: 1px solid rgba(255, 255, 255, 0.22);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
            font-size: 0.75rem;
            font-weight: 700;
            color: #ffffff;
            letter-spacing: 0.03em;
        }

        /* Form Column */
        .lg-form-panel {
            padding: 2.25rem 1.75rem;
            background-color: var(--color-canvas);
            display: flex;
            flex-direction: column;
            justify-content: center;
        }

        @media (min-width: 640px) {
            .lg-form-panel {
                padding: 3rem;
            }
        }

        .lg-form-eyebrow {
            display: inline-block;
            font-size: 0.75rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: var(--color-brand-dark);
            margin-bottom: 0.4rem;
        }

        .lg-form-title {
            font-family: 'Roboto Slab', Georgia, serif;
            font-size: 1.625rem;
            font-weight: 700;
            line-height: 1.2;
            color: var(--color-heading);
            margin: 0 0 0.5rem;
        }

        .lg-form-subtitle {
            font-size: 0.9375rem;
            line-height: 1.5;
            color: var(--color-body);
            margin: 0 0 1.75rem;
        }

        /* High-Contrast Filament Form Overrides */
        .lg-form-panel .fi-fo-field-wrp-label label,
        .lg-form-panel .fi-fo-field-wrp-label span {
            color: #1a1a1a !important;
            font-weight: 800 !important;
            font-size: 0.875rem !important;
        }

        .lg-form-panel .fi-input-wrp {
            background-color: #ffffff !important;
            border: 2px solid #272727 !important;
            border-radius: 0.5rem !important;
            box-shadow: none !important;
            transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
        }

        .lg-form-panel .fi-input-wrp:focus-within {
            border-color: var(--color-brand) !important;
            box-shadow: 0 0 0 3px rgba(247, 34, 16, 0.2) !important;
        }

        .lg-form-panel .fi-input-wrp input {
            color: #1a1a1a !important;
            font-weight: 600 !important;
            font-size: 0.9375rem !important;
            padding-top: 0.625rem !important;
            padding-bottom: 0.625rem !important;
        }

        .lg-form-panel .fi-input-wrp input::placeholder {
            color: #717171 !important;
        }

        .lg-form-panel .fi-input-wrp-suffix button,
        .lg-form-panel .fi-input-wrp-suffix svg {
            color: #272727 !important;
        }

        .lg-form-panel .fi-checkbox-input {
            border: 2px solid #272727 !important;
            border-radius: 0.25rem !important;
        }

        .lg-form-panel .fi-checkbox-input:checked {
            background-color: var(--color-accent) !important;
            border-color: var(--color-accent) !important;
        }

        .lg-form-panel label:has(.fi-checkbox-input) span {
            color: #1a1a1a !important;
            font-weight: 700 !important;
        }

        .lg-form-panel .fi-form-actions .fi-btn {
            background-color: var(--color-brand-dark) !important;
            color: #ffffff !important;
            border: 2px solid var(--color-brand-dark) !important;
            border-radius: 0.5rem !important;
            padding: 0.72rem 1.25rem !important;
            font-size: 0.9375rem !important;
            font-weight: 800 !important;
            letter-spacing: 0.02em !important;
            box-shadow: 0 6px 16px rgba(212, 25, 9, 0.24) !important;
            transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease !important;
        }

        .lg-form-panel .fi-form-actions .fi-btn:hover {
            background-color: var(--color-accent) !important;
            border-color: var(--color-accent) !important;
            box-shadow: 0 6px 16px rgba(51, 50, 137, 0.28) !important;
        }

        .lg-form-panel .fi-form-actions .fi-btn:focus-visible {
            outline: 3px solid #272727 !important;
            outline-offset: 2px !important;
        }

        .lg-form-panel .fi-form-actions .fi-btn:active {
            transform: translateY(1px);
        }

        .lg-form-panel .fi-fo-field-wrp-error-message {
            color: #b91c1c !important;
            font-weight: 700 !important;
        }

        /* Footer (matches SiteFooter) */
        .lg-footer {
            border-top: 3px solid var(--color-brand);
            background-color: var(--color-canvas);
        }

        .lg-footer-inner {
            max-width: 80rem;
            margin: 0 auto;
            padding: 1.25rem 1rem;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            font-size: 0.8125rem;
            color: var(--color-body);
            font-weight: 600;
        }

        @media (min-width: 640px) {
            .lg-footer-inner {
                padding: 1.25rem 1.5rem;
            }
        }
    </style>

    {{-- Top Ecosystem Strip --}}
    <div class="lg-topbar">
        <div class="lg-topbar-inner">
            <div class="lg-topbar-left">
                <span class="lg-topbar-label">Ekosistem Lampung Geh</span>
                <span>•</span>
                <span>Newsroom Content Management System</span>
            </div>
        </div>
    </div>

    {{-- Site Header --}}
    <header class="lg-header">
        <div class="lg-header-inner">
            <a href="{{ config('app.frontend_url', 'http://localhost:3000') }}" class="lg-logo-link" aria-label="Lampung Geh News — Beranda">
                <img
                    src="{{ asset('images/logo-lampung-geh-news.png') }}"
                    alt="Lampung Geh News"
                    class="lg-logo-img"
                />
            </a>

            <div class="lg-header-actions">
                <a href="{{ config('app.frontend_url', 'http://localhost:3000') }}" class="lg-home-btn">
                    &larr; Beranda
                </a>
            </div>
        </div>
    </header>

    {{-- Main Split Card --}}
    <main class="lg-main">
        <div class="lg-grid-container">
            <section class="lg-editorial-panel" aria-label="Informasi Redaksi Lampung Geh">
                <div>
                    <div class="lg-section-kicker">
                        <span class="lg-live-dot" style="background-color: #ffffff;" aria-hidden="true"></span>
                        Lampung Geh CMS
                    </div>

                    <h1 class="lg-editorial-title">
                        Berita Terkini dan Terpercaya seputar Lampung.
                    </h1>

                    <p class="lg-editorial-desc">
                        Masuk ke ruang redaksi untuk mengelola liputan dari 15 kabupaten/kota, kurasi berita utama, moderasi komentar pembaca, dan publikasi media.
                    </p>

                    <ul class="lg-editorial-list">
                        <li class="lg-editorial-item">
                            <span class="lg-editorial-bullet" aria-hidden="true"></span>
                            <div>
                                <strong>Manajemen Artikel &amp; Rubrik</strong>
                                <span>Penyusunan draf, peninjauan editor, hingga penjadwalan tayang berita.</span>
                            </div>
                        </li>
                        <li class="lg-editorial-item">
                            <span class="lg-editorial-bullet" aria-hidden="true"></span>
                            <div>
                                <strong>Kontrol Akses Redaksi</strong>
                                <span>Hak akses terpisah untuk Administrator, Editor, dan Reporter.</span>
                            </div>
                        </li>
                    </ul>
                </div>

                <div class="lg-editorial-meta">
                    <span>LAMPUNG GEH NEWSROOM</span>
                    <span>15 KABUPATEN / KOTA</span>
                </div>
            </section>

            <section class="lg-form-panel" aria-label="Formulir Masuk">
                <span class="lg-form-eyebrow">Akses Redaksi</span>
                <h2 class="lg-form-title">{{ $this->getHeading() }}</h2>
                @if (filled($subheading = $this->getSubheading()))
                    <p class="lg-form-subtitle">{{ $subheading }}</p>
                @endif

                @if (filament()->hasRegistration())
                    <p class="lg-form-subtitle" style="margin-top: -1rem;">
                        {{ __('filament-panels::pages/auth/login.actions.register.before') }}
                        {{ $this->registerAction }}
                    </p>
                @endif

                {{ \Filament\Support\Facades\FilamentView::renderHook(\Filament\View\PanelsRenderHook::AUTH_LOGIN_FORM_BEFORE, scopes: $this->getRenderHookScopes()) }}

                <x-filament-panels::form id="form" wire:submit="authenticate">
                    {{ $this->form }}

                    <x-filament-panels::form.actions
                        :actions="$this->getCachedFormActions()"
                        :full-width="$this->hasFullWidthFormActions()"
                    />
                </x-filament-panels::form>

                {{ \Filament\Support\Facades\FilamentView::renderHook(\Filament\View\PanelsRenderHook::AUTH_LOGIN_FORM_AFTER, scopes: $this->getRenderHookScopes()) }}
            </section>
        </div>
    </main>

    {{-- Site Footer --}}
    <footer class="lg-footer">
        <div class="lg-footer-inner">
            <span>&copy; {{ date('Y') }} Lampung Geh News. Seluruh hak cipta dilindungi.</span>
            <span>Liputan jernih, cepat, dan mendalam dari 15 kabupaten/kota.</span>
        </div>
    </footer>
</div>
