import fs from 'node:fs';
import path from 'node:path';
import {
  BACKEND_DIR,
  FRONTEND_DIR,
  fail,
  header,
  info,
  ok,
  runStream,
} from './_shared.mjs';

async function main() {
  console.log('LampungGeh Post-Pull Sync');

  header('1. Update Dependency');
  info('composer install di backend/ ...');
  await runStream('composer', ['install', '--no-interaction', '--prefer-dist'], {
    cwd: BACKEND_DIR,
  });

  info('npm install di backend/ ...');
  await runStream('npm', ['install', '--no-package-lock'], { cwd: BACKEND_DIR });

  const frontendLock = path.join(FRONTEND_DIR, 'package-lock.json');
  const frontendArgs = fs.existsSync(frontendLock) ? ['ci'] : ['install'];
  info(`npm ${frontendArgs[0]} di frontend/ ...`);
  await runStream('npm', frontendArgs, { cwd: FRONTEND_DIR });

  header('2. Migrasi & Bersihkan Cache');
  info('php artisan migrate --force ...');
  await runStream('php', ['artisan', 'migrate', '--force'], { cwd: BACKEND_DIR });

  info('php artisan optimize:clear ...');
  await runStream('php', ['artisan', 'optimize:clear'], { cwd: BACKEND_DIR });

  header('3. Rebuild Asset Backend');
  await runStream('npm', ['--prefix', BACKEND_DIR, 'run', 'build']);

  console.log('');
  ok('Sync selesai! Jalankan `npm run dev` untuk memulai development server.');
}

main().catch((err) => {
  fail(err?.message ?? String(err));
  process.exit(1);
});
