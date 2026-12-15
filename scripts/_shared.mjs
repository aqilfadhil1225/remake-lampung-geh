import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
export const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');

export const IS_WIN = process.platform === 'win32';
export const IS_MAC = process.platform === 'darwin';
export const IS_LINUX = process.platform === 'linux';

export function ok(msg) {
  console.log(`  [OK]   ${msg}`);
}

export function warn(msg) {
  console.log(`  [WARN] ${msg}`);
}

export function fail(msg) {
  console.log(`  [FAIL] ${msg}`);
}

export function info(msg) {
  console.log(`  [..]   ${msg}`);
}

export function header(title) {
  console.log(`\n=== ${title} ===`);
}

/**
 * Parse a .env file into a key-value map.
 * @param {string} filePath
 * @returns {Record<string, string>}
 */
export function parseEnvFile(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) {
    return result;
  }

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }

  return result;
}

/**
 * Update or append a key in a .env file while preserving comments and LF endings.
 * @param {string} filePath
 * @param {string} key
 * @param {string} value
 */
export function setEnvValue(filePath, key, value) {
  const content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  const lines = content.split(/\r?\n/);
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp(`^\\s*${escapedKey}\\s*=`);
  const formattedValue = /[\s#"'$]/.test(value) ? `"${value.replace(/"/g, '\\"')}"` : value;

  let replaced = false;
  const updated = lines.map((line) => {
    if (!replaced && matcher.test(line)) {
      replaced = true;
      return `${key}=${formattedValue}`;
    }
    return line;
  });

  if (!replaced) {
    if (updated.length > 0 && updated[updated.length - 1] !== '') {
      updated.push('');
    }
    updated.push(`${key}=${formattedValue}`);
  }

  fs.writeFileSync(filePath, `${updated.join('\n').replace(/\n+$/, '')}\n`, 'utf8');
}

/**
 * Resolve Windows command wrapper (.cmd) safely when spawning tools like npm/composer/npx.
 */
function resolveCommand(cmd) {
  if (!IS_WIN) {
    return { command: cmd, useShell: false };
  }
  if (cmd === 'npm' || cmd === 'npx') {
    return { command: `${cmd}.cmd`, useShell: true };
  }
  if (cmd === 'composer') {
    return { command: 'composer', useShell: true };
  }
  return { command: cmd, useShell: false };
}

/**
 * Run a command synchronously and capture stdout/stderr.
 * @param {string} cmd
 * @param {string[]} args
 * @param {{ cwd?: string, env?: NodeJS.ProcessEnv }} [opts]
 */
export function runCapture(cmd, args, opts = {}) {
  const { command, useShell } = resolveCommand(cmd);
  const res = spawnSync(command, args, {
    cwd: opts.cwd ?? ROOT_DIR,
    env: opts.env ? { ...process.env, ...opts.env } : process.env,
    encoding: 'utf8',
    shell: useShell,
    windowsHide: true,
  });

  return {
    status: res.status ?? 1,
    stdout: (res.stdout ?? '').trim(),
    stderr: (res.stderr ?? '').trim(),
    error: res.error,
  };
}

/**
 * Run a command streaming output to the parent stdio. Throws on non-zero exit unless allowFail=true.
 * @param {string} cmd
 * @param {string[]} args
 * @param {{ cwd?: string, env?: NodeJS.ProcessEnv, allowFail?: boolean }} [opts]
 * @returns {Promise<number>}
 */
export function runStream(cmd, args, opts = {}) {
  const { command, useShell } = resolveCommand(cmd);
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: opts.cwd ?? ROOT_DIR,
      env: opts.env ? { ...process.env, ...opts.env } : process.env,
      stdio: 'inherit',
      shell: useShell,
    });

    child.on('error', (err) => {
      if (opts.allowFail) {
        resolve(1);
      } else {
        reject(err);
      }
    });

    child.on('exit', (code) => {
      const exitCode = code ?? 1;
      if (exitCode !== 0 && !opts.allowFail) {
        reject(new Error(`Command failed (${exitCode}): ${cmd} ${args.join(' ')}`));
      } else {
        resolve(exitCode);
      }
    });
  });
}

/**
 * Extract URL host (e.g. '127.0.0.1' or 'localhost') safely.
 */
export function extractHost(rawUrl) {
  if (!rawUrl) {
    return null;
  }
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return null;
  }
}
