import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import {
  BACKEND_DIR,
  FRONTEND_DIR,
  IS_LINUX,
  IS_MAC,
  IS_WIN,
  extractHost,
  fail,
  header,
  info,
  ok,
  parseEnvFile,
  runCapture,
  warn,
} from './_shared.mjs';

let requiredFailures = 0;

function markFail(msg, fixByOs) {
  requiredFailures++;
  fail(msg);
  if (fixByOs) {
    const hint = IS_WIN ? fixByOs.win : IS_MAC ? fixByOs.mac : fixByOs.linux;
    if (hint) {
      info(`Fix: ${hint}`);
    }
  }
}

function compareSemver(actual, minMajor, minMinor) {
  const match = /^(\d+)\.(\d+)/.exec(actual.trim());
  if (!match) {
    return false;
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return major > minMajor || (major === minMajor && minor >= minMinor);
}

function checkPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', (err) => {
      resolve(err.code !== 'EADDRINUSE');
    });
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '127.0.0.1');
  });
}

async function main() {
  console.log('LampungGeh Cross-OS Environment Doctor');

  // -------------------------------------------------------------------------
  // 1. WAJIB (Required)
  // -------------------------------------------------------------------------
  header('1. Pemeriksaan Wajib (Required)');

  // Node.js >= 20
  const nodeVersion = process.versions.node;
  if (compareSemver(nodeVersion, 20, 0)) {
    ok(`Node.js v${nodeVersion} (>= 20)`);
  } else {
    markFail(`Node.js v${nodeVersion} terlalu lama (wajib >= 20)`, {
      win: 'Install Node.js 20+ LTS dari https://nodejs.org atau `winget install OpenJS.NodeJS.LTS`',
      mac: '`brew install node@20`',
      linux: 'Install Node.js 20+ via nvm (`nvm install 20`) atau NodeSource',
    });
  }

  // PHP >= 8.2
  const phpRes = runCapture('php', ['-r', 'echo PHP_VERSION;']);
  const phpOk = phpRes.status === 0 && compareSemver(phpRes.stdout, 8, 2);
  if (phpOk) {
    ok(`PHP ${phpRes.stdout} (>= 8.2)`);
  } else {
    markFail(
      phpRes.status === 0
        ? `PHP ${phpRes.stdout} terlalu lama (wajib >= 8.2, disarankan 8.3)`
        : 'PHP CLI tidak ditemukan di PATH',
      {
        win: 'Install Laragon / Laravel Herd / XAMPP PHP 8.3+ dan tambahkan folder PHP ke PATH',
        mac: '`brew install php@8.3`',
        linux: '`sudo apt install php8.3-cli` (atau Ondrej PPA)',
      },
    );
  }

  // PHP Extensions
  if (phpRes.status === 0) {
    const extRes = runCapture('php', [
      '-r',
      'echo json_encode(["exts" => array_map("strtolower", get_loaded_extensions()), "webp" => function_exists("imagewebp")]);',
    ]);
    let loaded = [];
    let hasWebp = false;
    try {
      const parsed = JSON.parse(extRes.stdout || '{}');
      loaded = parsed.exts ?? [];
      hasWebp = Boolean(parsed.webp);
    } catch {
      loaded = [];
    }

    const requiredExts = ['gd', 'intl', 'pdo_sqlite', 'pdo_mysql', 'fileinfo', 'mbstring', 'zip'];
    for (const ext of requiredExts) {
      if (loaded.includes(ext)) {
        if (ext === 'gd' && !hasWebp) {
          markFail('Ekstensi PHP `gd` aktif tetapi dukungan WebP (`imagewebp`) tidak tersedia', {
            win: 'Gunakan build PHP 8.3+ resmi (Windows/Laragon/Herd) yang menyertakan libwebp pada php_gd.dll',
            mac: '`brew reinstall php@8.3` (pastikan libwebp terhubung)',
            linux: '`sudo apt install php8.3-gd`',
          });
        } else {
          ok(`PHP ext: ${ext}${ext === 'gd' ? ' (WebP OK)' : ''}`);
        }
      } else {
        markFail(`Ekstensi PHP \`${ext}\` belum aktif`, {
          win: `Aktifkan \`extension=${ext}\` di php.ini (Laragon: Menu -> PHP -> php.ini)`,
          mac: `Pastikan ekstensi ${ext} aktif di \`php --ini\` (Homebrew PHP biasanya sudah menyertakannya)`,
          linux: `\`sudo apt install php8.3-${ext.replace('pdo_', '')}\``,
        });
      }
    }
  }

  // Composer
  const compRes = runCapture('composer', ['--version']);
  if (compRes.status === 0) {
    ok(compRes.stdout.split(/\r?\n/)[0]);
  } else {
    markFail('Composer tidak ditemukan di PATH', {
      win: 'Install Composer dari https://getcomposer.org/Composer-Setup.exe atau gunakan terminal Laragon/Herd',
      mac: '`brew install composer`',
      linux: '`sudo apt install composer` atau install dari https://getcomposer.org',
    });
  }

  // Ports 8000 & 3000
  for (const [port, label] of [
    [8000, 'Laravel API (:8000)'],
    [3000, 'Next.js Web (:3000)'],
  ]) {
    const free = await checkPortAvailable(port);
    if (free) {
      ok(`Port ${port} tersedia untuk ${label}`);
    } else {
      warn(`Port ${port} sedang dipakai proses lain (pastikan bukan instance lama ${label})`);
    }
  }

  // .env consistency
  const backendEnvPath = path.join(BACKEND_DIR, '.env');
  const frontendEnvPath = path.join(FRONTEND_DIR, '.env.local');
  const hasBackendEnv = fs.existsSync(backendEnvPath);
  const hasFrontendEnv = fs.existsSync(frontendEnvPath);

  if (!hasBackendEnv || !hasFrontendEnv) {
    warn(
      `File env belum lengkap (${!hasBackendEnv ? 'backend/.env ' : ''}${!hasFrontendEnv ? 'frontend/.env.local' : ''}). Jalankan \`npm run setup\` untuk membuat otomatis.`,
    );
  } else {
    const bEnv = parseEnvFile(backendEnvPath);
    const fEnv = parseEnvFile(frontendEnvPath);

    const bSecret = bEnv.NEXT_REVALIDATE_SECRET ?? '';
    const fSecret = fEnv.NEXT_REVALIDATE_SECRET ?? fEnv.REVALIDATE_SECRET ?? '';
    if (bSecret && fSecret && bSecret === fSecret) {
      ok('NEXT_REVALIDATE_SECRET cocok antara backend/.env dan frontend/.env.local');
    } else {
      markFail('NEXT_REVALIDATE_SECRET tidak cocok atau kosong antara backend/.env dan frontend/.env.local', {
        win: 'Jalankan `npm run setup` atau samakan nilai NEXT_REVALIDATE_SECRET di kedua file .env',
        mac: 'Jalankan `npm run setup` atau samakan nilai NEXT_REVALIDATE_SECRET di kedua file .env',
        linux: 'Jalankan `npm run setup` atau samakan nilai NEXT_REVALIDATE_SECRET di kedua file .env',
      });
    }

    const hosts = [
      ['backend APP_URL', extractHost(bEnv.APP_URL)],
      ['backend NEXT_REVALIDATE_URL', extractHost(bEnv.NEXT_REVALIDATE_URL)],
      ['frontend API_BASE_URL', extractHost(fEnv.API_BASE_URL)],
      ['frontend NEXT_PUBLIC_MEDIA_ORIGIN', extractHost(fEnv.NEXT_PUBLIC_MEDIA_ORIGIN)],
      ['frontend NEXT_PUBLIC_SITE_URL', extractHost(fEnv.NEXT_PUBLIC_SITE_URL)],
    ].filter(([, h]) => h !== null);

    const nonLoopbackIp = hosts.filter(([, h]) => h === 'localhost');
    if (nonLoopbackIp.length > 0) {
      warn(
        `Host \`localhost\` terdeteksi pada ${nonLoopbackIp.map(([k]) => k).join(', ')}. Disarankan konsisten memakai \`127.0.0.1\` agar cookie session & CORS tidak bermasalah.`,
      );
    } else if (hosts.length > 0) {
      ok('Konsistensi host 127.0.0.1 antar .env backend & frontend OK');
    }
  }

  // -------------------------------------------------------------------------
  // 2. OPSIONAL QA (Optional)
  // -------------------------------------------------------------------------
  header('2. Pemeriksaan Opsional QA (Tidak memblokir dev lokal)');

  const pyCmd = IS_WIN ? 'python' : 'python3';
  const pyRes = runCapture(pyCmd, ['--version']);
  if (pyRes.status === 0) {
    ok(`Python: ${pyRes.stdout}`);
    const schRes = runCapture(pyCmd, ['-m', 'schemathesis', '--version']);
    if (schRes.status === 0) {
      ok(`Schemathesis: ${schRes.stdout.split(/\r?\n/)[0]}`);
    } else {
      warn('Schemathesis belum terpasang (opsional untuk contract testing: `pip install schemathesis`)');
    }
  } else {
    warn('Python3 tidak ditemukan (opsional untuk QA contract testing dengan Schemathesis)');
  }

  const pwBin = path.join(
    FRONTEND_DIR,
    'node_modules',
    '.bin',
    IS_WIN ? 'playwright.cmd' : 'playwright',
  );
  if (fs.existsSync(pwBin)) {
    const pwRes = runCapture('npx', ['--prefix', FRONTEND_DIR, 'playwright', '--version']);
    if (pwRes.status === 0) {
      ok(`Playwright: ${pwRes.stdout}`);
    } else {
      warn('Playwright terpasang tetapi gagal cek versi (opsional untuk `npm --prefix frontend run test:e2e`)');
    }
  } else {
    warn('Playwright belum terpasang di frontend/node_modules (opsional untuk E2E test)');
  }

  // -------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------
  console.log('');
  if (requiredFailures > 0) {
    fail(`${requiredFailures} pemeriksaan wajib gagal. Perbaiki item di atas lalu jalankan \`npm run doctor\` ulang.`);
    process.exit(1);
  }

  ok('Semua pemeriksaan wajib lolos! Siap menjalankan `npm run setup` atau `npm run dev`.');
}

main().catch((err) => {
  fail(err?.message ?? String(err));
  process.exit(1);
});
