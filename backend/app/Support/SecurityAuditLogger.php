<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class SecurityAuditLogger
{
    /**
     * Key konteks yang tidak boleh pernah ditulis ke log (case-insensitive).
     */
    private const SENSITIVE_KEY_PATTERN = '/pass(word|wd)?|secret|token|api[_-]?key|cookie|authorization|credential|session/i';

    /**
     * Tulis event audit keamanan terstruktur ke channel `security`.
     *
     * Tidak pernah melempar exception: kegagalan logging tidak boleh
     * mengganggu alur request utama.
     *
     * @param  array<string, mixed>  $context
     */
    public static function record(string $event, array $context = []): void
    {
        $payload = [
            'timestamp' => now()->toIso8601String(),
            'event' => $event,
            'actor_id' => self::actorId(),
            'ip' => self::clientIp(),
            'path' => self::requestPath(),
            'context' => self::sanitize($context),
        ];

        try {
            Log::channel('security')->info($event, $payload);
        } catch (\Throwable) {
            try {
                Log::info($event, $payload);
            } catch (\Throwable) {
                // abaikan — audit logging tidak boleh memutus request
            }
        }
    }

    private static function actorId(): ?int
    {
        try {
            $id = auth()->id();

            return $id === null ? null : (int) $id;
        } catch (\Throwable) {
            return null;
        }
    }

    private static function clientIp(): ?string
    {
        try {
            return request()?->ip();
        } catch (\Throwable) {
            return null;
        }
    }

    private static function requestPath(): ?string
    {
        try {
            return request()?->path();
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Buang key sensitif secara rekursif dan normalkan nilai agar JSON-safe.
     *
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private static function sanitize(array $context): array
    {
        $clean = [];

        foreach ($context as $key => $value) {
            if (is_string($key) && preg_match(self::SENSITIVE_KEY_PATTERN, $key) === 1) {
                continue;
            }

            $clean[$key] = self::sanitizeValue($value);
        }

        return $clean;
    }

    private static function sanitizeValue(mixed $value): mixed
    {
        if ($value instanceof Model) {
            return ['id' => $value->getKey()];
        }

        if (is_array($value)) {
            $out = [];
            foreach ($value as $key => $item) {
                if (is_string($key) && preg_match(self::SENSITIVE_KEY_PATTERN, $key) === 1) {
                    continue;
                }
                $out[$key] = self::sanitizeValue($item);
            }

            return $out;
        }

        if ($value instanceof \BackedEnum) {
            return $value->value;
        }

        if ($value instanceof \UnitEnum) {
            return $value->name;
        }

        if (is_object($value)) {
            return get_class($value);
        }

        if (is_string($value) && mb_strlen($value) > 500) {
            return Str::limit($value, 500, '…');
        }

        return $value;
    }
}
