<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class AllowedVideoUrl implements ValidationRule
{
    /**
     * Host video yang diizinkan (exact match, lowercase).
     *
     * @var array<int, string>
     */
    private const ALLOWED_HOSTS = [
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'youtu.be',
        'instagram.com',
        'www.instagram.com',
        'tiktok.com',
        'www.tiktok.com',
        'vm.tiktok.com',
        'vimeo.com',
        'player.vimeo.com',
    ];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null || $value === '') {
            return;
        }

        if (! is_string($value)) {
            $fail('The :attribute must be a valid HTTPS URL from an allowed video provider.');

            return;
        }

        if (preg_match('/[\x00-\x1F\x7F]/', $value) === 1) {
            $fail('The :attribute contains invalid control characters.');

            return;
        }

        $parts = parse_url($value);

        if ($parts === false || ! isset($parts['scheme'], $parts['host'])) {
            $fail('The :attribute must be a valid HTTPS URL from an allowed video provider.');

            return;
        }

        if (strtolower((string) $parts['scheme']) !== 'https') {
            $fail('The :attribute must use the https:// scheme.');

            return;
        }

        if (isset($parts['user']) || isset($parts['pass'])) {
            $fail('The :attribute must not contain URL credentials.');

            return;
        }

        $host = strtolower((string) $parts['host']);
        $bareHost = trim($host, '[]');

        if (filter_var($bareHost, FILTER_VALIDATE_IP) !== false) {
            $fail('The :attribute must not use an IP address as host.');

            return;
        }

        if ($host === 'localhost'
            || str_ends_with($host, '.local')
            || str_ends_with($host, '.internal')) {
            $fail('The :attribute must not use a local or internal host.');

            return;
        }

        if (! in_array(rtrim($host, '.'), self::ALLOWED_HOSTS, true)) {
            $fail('The :attribute host is not in the allowed video provider list.');
        }
    }
}
