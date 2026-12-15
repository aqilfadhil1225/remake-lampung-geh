import readline from 'node:readline';
import { spawn, spawnSync } from 'node:child_process';
import { BACKEND_DIR, FRONTEND_DIR, IS_WIN } from './_shared.mjs';

const children = [];
let shuttingDown = false;

function pipeWithPrefix(stream, prefix, target) {
  if (!stream) {
    return;
  }
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  rl.on('line', (line) => {
    target.write(`${prefix} ${line}\n`);
  });
}

function killProcessTree(child) {
  if (!child.pid || child.killed) {
    return;
  }

  if (IS_WIN) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    return;
  }

  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore already exited
    }
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  console.log('\n[DEV] Menghentikan semua proses...');

  for (const child of children) {
    killProcessTree(child);
  }

  if (!IS_WIN) {
    setTimeout(() => {
      for (const child of children) {
        if (child.pid && child.exitCode === null) {
          try {
            process.kill(-child.pid, 'SIGKILL');
          } catch {
            // ignore
          }
        }
      }
      process.exit(exitCode);
    }, 1500).unref();
  } else {
    process.exit(exitCode);
  }
}

function spawnService({ label, cmd, args, cwd, env = {} }) {
  const useShell = IS_WIN && (cmd === 'npm' || cmd === 'npx');
  const command = useShell ? `${cmd}.cmd` : cmd;

  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: !IS_WIN,
    shell: useShell,
    windowsHide: true,
  });

  children.push(child);

  pipeWithPrefix(child.stdout, label, process.stdout);
  pipeWithPrefix(child.stderr, label, process.stderr);

  child.on('error', (err) => {
    console.error(`${label} Gagal menjalankan proses: ${err.message}`);
    shutdown(1);
  });

  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.error(`${label} Berhenti (code=${code ?? 'null'}, signal=${signal ?? 'none'}).`);
      shutdown(code && code !== 0 ? code : 0);
    }
  });

  return child;
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

console.log('[DEV] Menjalankan API (:8000), Queue Worker, dan Web (:3000)...');
console.log('[DEV] Tekan Ctrl+C untuk menghentikan seluruh proses.\n');

const apiEnv = IS_WIN ? {} : { PHP_CLI_SERVER_WORKERS: '4' };

spawnService({
  label: '[API]  ',
  cmd: 'php',
  args: ['artisan', 'serve', '--host=127.0.0.1', '--port=8000'],
  cwd: BACKEND_DIR,
  env: apiEnv,
});

spawnService({
  label: '[QUEUE]',
  cmd: 'php',
  args: ['artisan', 'queue:work', '--tries=3'],
  cwd: BACKEND_DIR,
});

spawnService({
  label: '[WEB]  ',
  cmd: 'npm',
  args: ['--prefix', FRONTEND_DIR, 'run', 'dev', '--', '-H', '127.0.0.1', '-p', '3000'],
  cwd: FRONTEND_DIR,
});
