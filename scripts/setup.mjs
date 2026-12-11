import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  BACKEND_DIR,
  FRONTEND_DIR,
  IS_WIN,
  fail,
  header,
  info,
  ok,
  parseEnvFile,
  runCapture,
  runStream,
  setEnvValue,
  warn,
} from './_shared.mjs';

function ensureEnvFile(examplePath, targetPath, label) {
  if (fs.existsSync(targetPath)) {
    ok(`${label} sudah ada (dipertahankan, tidak ditimpa)`);
    return false;
  }
  fs.copyFileSync(examplePath, targetPath);
  ok(`${label} dibuat dari ${path.basename(examplePath)}`);
  return true;
}

async function main() {
  console.log('LampungGeh Idempotent Local Setup');

  // 1. Copy .env.example if missing
  header('1. Menyiapkan File Environment (.env)');
  const backendEnvPath = path.join(BACKEND_DIR, '.env');
  const frontendEnvPath = path.join(FRONTEND_DIR, '.env.local');
  ensureEnvFile(path.join(BACKEND_DIR, '.env.example'), backendEnvPath, 'backend/.env');
  ensureEnvFile(path.join(FRONTEND_DIR, '.env.example'), frontendEnvPath, 'frontend/.env.local');

  // 2. Sync REVALIDATE_SECRET identically across backend & frontend
  header('2. Sinkronisasi Secret & APP_KEY');
  const bEnv = parseEnvFile(backendEnvPath);
  const fEnv = parseEnvFile(frontendEnvPath);

  const sharedRevalidateSecret =
    bEnv.NEXT_REVALIDATE_SECRET ||
    fEnv.NEXT_REVALIDATE_SECRET ||
    fEnv.REVALIDATE_SECRET ||
    crypto.randomBytes(24).toString('hex');

  if (bEnv.NEXT_REVALIDATE_SECRET !== sharedRevalidateSecret) {
    setEnvValue(backendEnvPath, 'NEXT_REVALIDATE_SECRET', sharedRevalidateSecret);
  }
  if ((fEnv.NEXT_REVALIDATE_SECRET ?? '') !== sharedRevalidateSecret) {
    setEnvValue(frontendEnvPath, 'NEXT_REVALIDATE_SECRET', sharedRevalidateSecret);
  }
  ok('NEXT_REVALIDATE_SECRET disinkronkan antara backend/.env dan frontend/.env.local');

  // Ensure DEV_SAMPLE_PASSWORD has a local dev value if empty (so DevSampleSeeder can run out of the box)
  if ((bEnv.APP_ENV ?? 'local') !== 'production' && !bEnv.DEV_SAMPLE_PASSWORD) {
    const generatedDevPass = `DevLpg_${crypto.randomBytes(8).toString('hex')}1`;
    setEnvValue(backendEnvPath, 'DEV_SAMPLE_PASSWORD', generatedDevPass);
    ok('DEV_SAMPLE_PASSWORD diisi otomatis untuk akun demo lokal');
  }

  // 3. Install dependencies
  header('3. Install Dependency (Composer & npm)');
  info('Menjalankan composer install di backend/ ...');
  await runStream('composer', ['install', '--no-interaction', '--prefer-dist'], {
    cwd: BACKEND_DIR,
  });

  info('Menjalankan npm install di backend/ ...');
  await runStream('npm', ['install', '--no-package-lock'], { cwd: BACKEND_DIR });

  const frontendLock = path.join(FRONTEND_DIR, 'package-lock.json');
  const frontendArgs = fs.existsSync(frontendLock) ? ['ci'] : ['install'];
  info(`Menjalankan npm ${frontendArgs[0]} di frontend/ ...`);
  await runStream('npm', frontendArgs, { cwd: FRONTEND_DIR });

  // 4. Generate APP_KEY if missing
  header('4. Database & Migrasi');
  const refreshedBackendEnv = parseEnvFile(backendEnvPath);
  if (!refreshedBackendEnv.APP_KEY) {
    info('Menggenerate APP_KEY...');
    await runStream('php', ['artisan', 'key:generate', '--force'], { cwd: BACKEND_DIR });
  } else {
    ok('APP_KEY sudah terisi');
  }

  // Create SQLite file if DB_CONNECTION=sqlite
  const dbConnection = refreshedBackendEnv.DB_CONNECTION || 'sqlite';
  if (dbConnection === 'sqlite') {
    const dbRelOrAbs = refreshedBackendEnv.DB_DATABASE || 'database/database.sqlite';
    const dbPath = path.isAbsolute(dbRelOrAbs)
      ? dbRelOrAbs
      : path.join(BACKEND_DIR, dbRelOrAbs);
    if (dbRelOrAbs !== ':memory:' && !fs.existsSync(dbPath)) {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.writeFileSync(dbPath, '');
      ok(`File SQLite dibuat: ${path.relative(BACKEND_DIR, dbPath)}`);
    } else {
      ok(`Database SQLite siap: ${dbRelOrAbs}`);
    }
  } else {
    ok(`Menggunakan koneksi database: ${dbConnection} (konfigurasi user dipertahankan)`);
  }

  info('Menjalankan migrasi database...');
  await runStream('php', ['artisan', 'migrate', '--force'], { cwd: BACKEND_DIR });

  info('Menjalankan seeder dasar (idempoten)...');
  await runStream('php', ['artisan', 'db:seed', '--force'], { cwd: BACKEND_DIR });

  info('Menjalankan DevSampleSeeder (akun Admin/Editor/Reporter & artikel contoh)...');
  const sampleSeedExit = await runStream(
    'php',
    ['artisan', 'db:seed', '--class=DevSampleSeeder', '--force'],
    { cwd: BACKEND_DIR, allowFail: true },
  );
  if (sampleSeedExit !== 0) {
    warn('DevSampleSeeder dilewati atau gagal (cek DEV_SAMPLE_PASSWORD di backend/.env).');
  }

  // 5. Storage symlink (with Windows junction fallback)
  header('5. Storage Link & Build Asset');
  const publicStorage = path.join(BACKEND_DIR, 'public', 'storage');
  const targetStorage = path.join(BACKEND_DIR, 'storage', 'app', 'public');
  if (fs.existsSync(publicStorage)) {
    ok('public/storage sudah tersedia');
  } else {
    const linkRes = runCapture('php', ['artisan', 'storage:link'], { cwd: BACKEND_DIR });
    if (linkRes.status === 0) {
      ok('public/storage symlink berhasil dibuat');
    } else if (IS_WIN) {
      warn('artisan storage:link gagal (kemungkinan Windows error 1314). Mencoba fallback junction...');
      const juncRes = runCapture('cmd', ['/c', 'mklink', '/J', publicStorage, targetStorage], {
        cwd: BACKEND_DIR,
      });
      if (juncRes.status === 0) {
        ok('public/storage junction berhasil dibuat');
      } else {
        fail('Gagal membuat public/storage symlink/junction di Windows.');
        info(`Jalankan terminal sebagai Administrator lalu eksekusi: mklink /J "${publicStorage}" "${targetStorage}"`);
      }
    } else {
      warn(`php artisan storage:link gagal: ${linkRes.stderr || linkRes.stdout}`);
    }
  }

  info('Build asset Vite backend...');
  await runStream('npm', ['--prefix', BACKEND_DIR, 'run', 'build']);

  console.log('');
  ok('Setup selesai! Jalankan `npm run dev` untuk menyalakan API, Queue Worker, dan Frontend.');
}

main().catch((err) => {
  fail(err?.message ?? String(err));
  process.exit(1);
});
