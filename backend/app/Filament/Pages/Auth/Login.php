<?php

namespace App\Filament\Pages\Auth;

use Filament\Pages\Auth\Login as BaseLogin;
use Illuminate\Contracts\Support\Htmlable;

class Login extends BaseLogin
{
    protected static string $layout = 'filament-panels::components.layout.base';

    protected static string $view = 'filament.pages.auth.login';

    protected function getLayoutData(): array
    {
        return [];
    }

    public function getTitle(): string | Htmlable
    {
        return 'Masuk — Lampung Geh CMS';
    }

    public function getHeading(): string | Htmlable
    {
        return 'Masuk ke Portal Redaksi';
    }

    public function getSubheading(): string | Htmlable | null
    {
        return 'Gunakan kredensial administrator, editor, atau reporter Anda.';
    }
}
