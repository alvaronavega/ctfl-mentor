import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Shared safe-tar helpers (AXET-fc90be9b / AXET-0a5e21b3 / AXET-f710c812).
// Deterministic tar binary resolution, minimal environment and pre-extraction
// archive listing validation.

let cachedTarPath: string | null | undefined;

export function resolveTarBinary(): string {
  if (cachedTarPath !== undefined) return cachedTarPath as string;
  const candidates =
    process.platform === 'win32'
      ? [
          process.env.RW_TAR_PATH,
          path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'),
        ].filter(Boolean)
      : [process.env.RW_TAR_PATH, '/usr/bin/tar', '/bin/tar'];

  let resolved: string | null = null;
  for (const cand of candidates) {
    try {
      const real = fs.realpathSync(String(cand));
      if (fs.statSync(real).isFile()) {
        resolved = real;
        break;
      }
    } catch {
      // try next candidate
    }
  }
  cachedTarPath = resolved;
  if (!resolved) {
    throw new Error(
      'Binário tar confiável não encontrado. Defina RW_TAR_PATH com um caminho absoluto para um tar confiável.'
    );
  }
  return resolved;
}

function tarEnv(): NodeJS.ProcessEnv {
  if (process.platform === 'win32') {
    return { SystemRoot: process.env.SystemRoot || 'C:\\Windows', PATH: '' };
  }
  return { PATH: '/usr/sbin:/usr/bin:/sbin:/bin' };
}

export function runTar(args: string[]): string {
  const tar = resolveTarBinary();
  return execFileSync(tar, args, {
    encoding: 'utf-8',
    env: tarEnv(),
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 16 * 1024 * 1024,
  });
}

function assertSafeEntryName(name: string): void {
  if (!name) throw new Error('Entrada de archive com nome vazio.');
  if (name.includes('\0')) throw new Error(`Entrada de archive contém NUL: ${JSON.stringify(name)}`);
  if (name.includes('\\')) throw new Error(`Entrada de archive contém backslash: ${name}`);
  if (name.startsWith('/') || /^[A-Za-z]:[\\/]/.test(name)) {
    throw new Error(`Entrada de archive com caminho absoluto: ${name}`);
  }
  if (name.split(/[\\/]/).some((seg) => seg === '..')) {
    throw new Error(`Entrada de archive com travessia de diretório (..): ${name}`);
  }
}

/** Validates `tar -tzvf` output before extraction (files/dirs only, no traversal). */
export function validateTarListingForTest(packFilePath: string, destDir: string): void {
  const listing = runTar(['-tzvf', packFilePath]);
  const destReal = path.resolve(destDir);
  for (const line of listing.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const firstToken = trimmed.split(/\s+/)[0] ?? '';
    const modeChar = firstToken.charAt(0);
    if (modeChar !== '-' && modeChar !== 'd') {
      throw new Error(`Entrada de archive com tipo não permitido (mode '${modeChar}'): ${trimmed}`);
    }
    const name = trimmed.slice(firstToken.length).trim();
    assertSafeEntryName(name);
    const resolved = path.resolve(destReal, name);
    const rel = path.relative(destReal, resolved);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`Entrada de archive resolve fora do destino: ${name}`);
    }
  }
}
