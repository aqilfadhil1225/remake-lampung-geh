<?php

/**
 * Lampung Geh — cross-platform dev environment bootstrap.
 *
 * Pure PHP (no shell commands) so it works identically on Windows Native
 * (Laragon/XAMPP) and WSL/Linux.
 *
 * Usage:
 *   php scripts/dev-setup.php doctor   # check prerequisites only
 *   php scripts/dev-setup.php setup    # idempotent full setup
 */

declare(strict_types=1);

$basePath = dirname(__DIR__);
$command = $argv[1] ?? 'doctor';

$failures = 0;

function out(string $message, string $type = 'info'): void
{
    $prefix = match ($type) {
        'ok' => "  [OK]   ",
        'warn' => "  [WARN] ",
        'fail' => "  [FAIL] ",
        default => "  [..]   ",
    };
    fwrite(STDOUT, $prefix.$message.PHP_EOL);
}

function fail(string $message): void
{
    global $failures;
    $failures++;
    out($message, 'fail');
}

function pass(string $message): void
{
    out($message, 'ok');
}

/**
 * Minimal .env parser (no shell, no vlucas/phpdotenv dependency required —
 * though the app itself will load it via artisan later).
 *
 * @return array<string, string>
 */
function parseEnvFile(string $path): array
{
    $values = [];
    if (! is_file($path)) {
        return $values;
    }

    foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || ! str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value);
        // Strip surrounding quotes.
        if (strlen($value) >= 2 && ($value[0] === '"' || $value[0] === "'") && substr($value, -1) === $value[0]) {
            $value = substr($value, 1, -1);
        }
        $values[$key] = $value;
    }

    return $values;
}

/**
 * Run an artisan command and stream output. Returns exit code.
 */
function artisan(string $basePath, string $args): int
{
    $php = PHP_BINARY;
    $artisan = $basePath.DIRECTORY_SEPARATOR.'artisan';
    $command = escapeshellarg($php).' '.escapeshellarg($artisan).' '.$args;

    $output = [];
    $exitCode = 0;

    if (PHP_OS_FAMILY === 'Windows') {
        // On Windows, proc_open avoids shell quoting pitfalls.
        $descriptors = [
            0 => ['pipe', 'r'],
            1 => ['pipe', 'w'],
            2 => ['pipe', 'w'],
        ];
        $process = proc_open($command, $descriptors, $pipes, $basePath);
        if (! is_resource($process)) {
            out("Failed to start artisan {$args}", 'fail');
            return 1;
        }
        fclose($pipes[0]);
        stream_copy_to_stream($pipes[1], STDOUT);
        stream_copy_to_stream($pipes[2], STDERR);
        fclose($pipes[1]);
        fclose($pipes[2]);
        $exitCode = proc_close($process);
    } else {
        exec($command.' 2>&1', $output, $exitCode);
        foreach ($output as $line) {
            fwrite(STDOUT, $line.PHP_EOL);
        }
    }

    return $exitCode;
}

function checkPhpVersion(): bool
{
    $version = PHP_VERSION;
    $required = '8.2';
    // composer.json platform fallback: if deps were resolved against PHP 8.3
    // (see config.platform.php), the minimum is effectively 8.3.
    $composerJson = json_decode((string) file_get_contents(dirname(__DIR__).DIRECTORY_SEPARATOR.'composer.json'), true);
    $platformPhp = $composerJson['config']['platform']['php'] ?? null;
    if (is_string($platformPhp)) {
        $platformMajorMinor = implode('.', array_slice(explode('.', $platformPhp), 0, 2));
        if (version_compare($platformMajorMinor, $required, '>')) {
            $required = $platformMajorMinor;
        }
    }

    if (version_compare($version, $required, '>=')) {
        pass("PHP {$version} (required >= {$required})");
        return true;
    }

    fail("PHP {$version} does not satisfy >= {$required}. Please upgrade PHP.");
    return false;
}

function checkExtensions(): bool
{
    $required = ['intl', 'gd', 'exif', 'zip', 'pdo_mysql', 'fileinfo'];
    $loaded = array_map('strtolower', get_loaded_extensions());
    $missing = [];

    foreach ($required as $ext) {
        if (in_array(strtolower($ext), $loaded, true)) {
            pass("extension: {$ext}");
        } else {
            $missing[] = $ext;
            fail("extension: {$ext} is NOT loaded");
        }
    }

    if ($missing !== []) {
        out('', 'info');
        out('To enable the missing extensions, add these lines to your php.ini', 'warn');
        out('(Laragon: click Menu -> PHP -> php.ini; XAMPP: C:\\xampp\\php\\php.ini; WSL: /etc/php/*/cli/php.ini):', 'warn');
        foreach ($missing as $ext) {
            fwrite(STDOUT, "    extension={$ext}".PHP_EOL);
        }
        out('Then restart your web server / PHP-FPM and re-run this script.', 'warn');
        return false;
    }

    return true;
}

function envPath(string $basePath): string
{
    return $basePath.DIRECTORY_SEPARATOR.'.env';
}

function checkEnvFile(string $basePath): bool
{
    $path = envPath($basePath);

    if (! is_file($path)) {
        fail('.env file does not exist');
        return false;
    }

    pass('.env file exists');
    return true;
}

function checkAppKey(string $basePath): bool
{
    $env = parseEnvFile(envPath($basePath));
    $key = trim((string) ($env['APP_KEY'] ?? ''));

    if ($key !== '') {
        pass('APP_KEY is set');
        return true;
    }

    fail('APP_KEY is empty');
    return false;
}

function checkDatabase(string $basePath): bool
{
    $env = parseEnvFile(envPath($basePath));
    $driver = $env['DB_CONNECTION'] ?? 'mysql';

    if ($driver === 'sqlite') {
        $dbPath = $env['DB_DATABASE'] ?? '';
        $full = str_starts_with($dbPath, '/') || preg_match('/^[A-Za-z]:[\\\\\\/]/', $dbPath)
            ? $dbPath
            : $basePath.DIRECTORY_SEPARATOR.$dbPath;

        if (is_file($full) || is_dir(dirname($full))) {
            pass("database (sqlite): {$dbPath}");
            return true;
        }

        fail("sqlite database file not found: {$dbPath}");
        return false;
    }

    if ($driver !== 'mysql') {
        out("database driver '{$driver}' — skipping connection check", 'warn');
        return true;
    }

    try {
        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s',
            $env['DB_HOST'] ?? '127.0.0.1',
            $env['DB_PORT'] ?? '3306',
            $env['DB_DATABASE'] ?? '',
        );
        new PDO($dsn, $env['DB_USERNAME'] ?? 'root', $env['DB_PASSWORD'] ?? '', [
            PDO::ATTR_TIMEOUT => 5,
        ]);
        pass('database connection (mysql) OK');
        return true;
    } catch (Throwable $e) {
        fail('database connection failed: '.$e->getMessage());
        return false;
    }
}

function storageLinkMatchesTarget(string $link, string $target): bool
{
    $resolvedLink = realpath($link);
    $resolvedTarget = realpath($target);

    if ($resolvedLink === false || $resolvedTarget === false) {
        return false;
    }

    $resolvedLink = str_replace('\\', '/', $resolvedLink);
    $resolvedTarget = str_replace('\\', '/', $resolvedTarget);

    return PHP_OS_FAMILY === 'Windows'
        ? strcasecmp($resolvedLink, $resolvedTarget) === 0
        : $resolvedLink === $resolvedTarget;
}

function checkStorageLink(string $basePath): bool
{
    $link = $basePath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'storage';
    $target = $basePath.DIRECTORY_SEPARATOR.'storage'.DIRECTORY_SEPARATOR.'app'.DIRECTORY_SEPARATOR.'public';

    if (is_link($link) || is_dir($link)) {
        // On Windows is_link may fail for junctions; check readability instead.
        if (is_dir($target) || is_link($target)) {
            pass('public/storage symlink exists');
            return true;
        }
    }

    if (storageLinkMatchesTarget($link, $target)) {
        pass('public/storage symlink exists');
        return true;
    }

    if (is_dir($link)) {
        pass('public/storage exists');
        return true;
    }

    fail('public/storage symlink is missing');
    return false;
}

function runDoctor(string $basePath): int
{
    global $failures;

    out('Lampung Geh — dev:doctor', 'info');
    out('', 'info');

    checkPhpVersion();
    checkExtensions();
    $envOk = checkEnvFile($basePath);

    if ($envOk) {
        checkAppKey($basePath);
        checkDatabase($basePath);
    } else {
        out('Skipping .env-dependent checks (run `composer dev:setup` first).', 'warn');
    }

    checkStorageLink($basePath);

    out('', 'info');
    if ($failures > 0) {
        out("{$failures} check(s) failed. Run `composer dev:setup` to fix what can be automated.", 'fail');
        return 1;
    }

    out('All checks passed. Environment looks ready.', 'ok');
    return 0;
}

function runSetup(string $basePath): int
{
    out('Lampung Geh — dev:setup', 'info');
    out('', 'info');

    // 1. Prerequisites that cannot be auto-fixed.
    $phpOk = checkPhpVersion();
    $extOk = checkExtensions();

    if (! $phpOk || ! $extOk) {
        out('', 'info');
        out('Fix the failures above, then re-run `composer dev:setup`.', 'fail');
        return 1;
    }

    // 2. Copy .env.example -> .env if missing.
    $envPath = envPath($basePath);
    $examplePath = $basePath.DIRECTORY_SEPARATOR.'.env.example';

    if (! is_file($envPath)) {
        if (! is_file($examplePath)) {
            fail('.env.example not found — cannot create .env');
            return 1;
        }
        if (copy($examplePath, $envPath)) {
            pass('Created .env from .env.example');
        } else {
            fail('Failed to copy .env.example to .env');
            return 1;
        }
    } else {
        pass('.env already exists (keeping it)');
    }

    // 3. APP_KEY.
    $env = parseEnvFile($envPath);
    if (trim((string) ($env['APP_KEY'] ?? '')) === '') {
        out('APP_KEY is empty — running artisan key:generate...', 'info');
        $code = artisan($basePath, 'key:generate --force');
        if ($code !== 0) {
            fail('artisan key:generate failed');
            return 1;
        }
        pass('APP_KEY generated');
    } else {
        pass('APP_KEY already set');
    }

    // 4. storage:link (Windows may need Developer Mode / admin for symlinks).
    $link = $basePath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'storage';
    $target = $basePath.DIRECTORY_SEPARATOR.'storage'.DIRECTORY_SEPARATOR.'app'.DIRECTORY_SEPARATOR.'public';
    if (! is_dir($link) && ! is_link($link) && ! storageLinkMatchesTarget($link, $target)) {
        out('Creating storage symlink...', 'info');
        $code = artisan($basePath, 'storage:link');

        if ($code === 0) {
            pass('storage:link succeeded');
        } else {
            out('', 'info');
            out('storage:link failed. On Windows this is usually a symlink privilege issue.', 'warn');
            out('Fix one of the following, then re-run `composer dev:setup`:', 'warn');
            out('  1. Enable Windows Developer Mode (Settings -> Privacy & security ->', 'warn');
            out('     For developers -> Developer Mode), OR', 'warn');
            out('  2. Run your terminal as Administrator and re-run this command.', 'warn');
            return 1;
        }
    } else {
        pass('public/storage already linked');
    }

    // 5. migrate --seed.
    out('Running migrations and seeders...', 'info');
    $code = artisan($basePath, 'migrate --seed --force');
    if ($code !== 0) {
        fail('artisan migrate --seed failed');
        return 1;
    }
    pass('migrate --seed completed');

    out('', 'info');
    out('Setup complete. Start the dev server with `composer dev`.', 'ok');
    return 0;
}

if ($command === 'doctor') {
    exit(runDoctor($basePath));
}

if ($command === 'setup') {
    exit(runSetup($basePath));
}

fwrite(STDERR, "Unknown command '{$command}'. Usage: php scripts/dev-setup.php [doctor|setup]".PHP_EOL);
exit(2);
