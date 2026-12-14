import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import type { InstalledPlugin, PluginManifestV1 } from './contracts';
import { getPluginsDir, loadInstalledPlugins } from './pluginLoader';

export type InstallPluginPackArgs = {
  projectRoot: string;
  packFilePath: string;
  expectedSha256?: string;
  /** Expected plugin id — the signature is bound to it (context rw-plugin-pack-v1). */
  expectedPluginId: string;
  /** Base64 Ed25519 signature of the signed message. Required. */
  packSignatureB64: string;
  pluginsDir?: string;
};

const PLUGIN_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const SIGNATURE_B64_MAX_LEN = 8192;
const MANIFEST_MAX_BYTES = 256 * 1024; // 256 KiB (AXET-dbf73c53)
const TRUSTED_KEYS_DIRNAME = path.join('.rw', 'trusted-plugin-keys');
const SIGNATURE_CONTEXT = 'rw-plugin-pack-v1';

function normalizeSha256(x: string) {
  return x.trim().toLowerCase().replace(/^sha256:/, '');
}

/**
 * Streams the file through sha256 in chunks instead of reading the whole
 * pack into memory (AXET-cf52a8df).
 */
function sha256File(filePath: string): string {
  const fd = fs.openSync(filePath, 'r');
  try {
    const hash = crypto.createHash('sha256');
    const buf = Buffer.alloc(64 * 1024);
    let bytesRead = 0;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, bytesRead));
    }
    return hash.digest('hex');
  } finally {
    fs.closeSync(fd);
  }
}

function isPluginManifestV1(x: any): x is PluginManifestV1 {
  return (
    x &&
    typeof x === 'object' &&
    x.manifestVersion === 1 &&
    typeof x.id === 'string' &&
    typeof x.kind === 'string' &&
    typeof x.title === 'string' &&
    typeof x.version === 'string'
  );
}

// ---------------------------------------------------------------------------
// Trusted publisher keys (AXET-f144dfae, AXET-94e161a8)
// ---------------------------------------------------------------------------

/**
 * Restrict `file:` references to basenames inside a fixed trusted-keys dir,
 * `.pem` extension and safe charset only (AXET-94e161a8).
 */
function readTrustedKeyFile(projectRoot: string, ref: string): string {
  if (!/^[A-Za-z0-9._-]+\.pem$/.test(ref)) {
    throw new Error(
      'Referência de chave confiável inválida: use apenas nome de arquivo .pem (sem caminhos).'
    );
  }
  const keysDir = path.resolve(projectRoot, TRUSTED_KEYS_DIRNAME);
  const fullPath = path.resolve(keysDir, ref);
  if (path.dirname(fullPath) !== keysDir) {
    throw new Error('Referência de chave confiável fora do diretório permitido.');
  }
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Arquivo de chave confiável não encontrado: ${ref}`);
  }
  return fs.readFileSync(fullPath, 'utf-8');
}

export function readTrustedPluginPublisherKeys(projectRoot: string): string[] {
  const raw = String(process.env.RW_TRUSTED_PLUGIN_PUBLISHER_KEYS || '').trim();
  if (!raw) {
    throw new Error(
      'Instalação de plugins recusada: configure RW_TRUSTED_PLUGIN_PUBLISHER_KEYS com pelo menos uma chave pública confiável.'
    );
  }
  const keys: string[] = [];
  for (const entry of raw.split(',')) {
    const item = entry.trim();
    if (!item) continue;
    if (item.startsWith('file:')) {
      keys.push(readTrustedKeyFile(projectRoot, item.slice('file:'.length)));
    } else {
      keys.push(item);
    }
  }
  if (keys.length === 0) {
    throw new Error('RW_TRUSTED_PLUGIN_PUBLISHER_KEYS está vazio ou malformado.');
  }
  return keys;
}

function enforcePolicyAllowlist(pluginId: string): void {
  const allowAll = String(process.env.RW_ALLOW_ALL_SIGNED_PLUGINS || '').trim() === 'true';
  const allowlistRaw = String(process.env.RW_ALLOWED_PLUGIN_IDS || '').trim();
  const allowlist = allowlistRaw
    ? allowlistRaw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
    : [];
  if (!allowAll && allowlist.length === 0) {
    throw new Error(
      'Política de plugins não configurada: defina RW_ALLOWED_PLUGIN_IDS ou RW_ALLOW_ALL_SIGNED_PLUGINS=true.'
    );
  }
  if (!allowAll && !allowlist.includes(pluginId.toLowerCase())) {
    throw new Error(`Plugin '${pluginId}' não está na allowlist (RW_ALLOWED_PLUGIN_IDS).`);
  }
}

// ---------------------------------------------------------------------------
// Signature verification (AXET-f144dfae, AXET-d32aa2e0)
// ---------------------------------------------------------------------------

export function buildSignedMessage(sha256Hex: string, pluginId: string): string {
  return `${SIGNATURE_CONTEXT}\nsha256:${normalizeSha256(sha256Hex)}\npluginId:${pluginId}`;
}

export function verifyPackSignatureOrThrow(params: {
  sha256Hex: string;
  expectedPluginId: string;
  packSignatureB64: string;
  trustedKeys: string[];
}): void {
  const { sha256Hex, expectedPluginId, packSignatureB64, trustedKeys } = params;
  const message = buildSignedMessage(sha256Hex, expectedPluginId);
  let sig: Buffer;
  try {
    sig = Buffer.from(packSignatureB64, 'base64');
  } catch {
    throw new Error('Assinatura do pack inválida (base64).');
  }
  for (const keyPem of trustedKeys) {
    try {
      const pub = crypto.createPublicKey(keyPem);
      if (crypto.verify(null, Buffer.from(message, 'utf-8'), pub, sig)) {
        return;
      }
    } catch {
      // Skip malformed keys; other trusted keys still get a chance.
    }
  }
  throw new Error('Assinatura do plugin pack inválida ou emitida por publisher não confiável.');
}

// ---------------------------------------------------------------------------
// tar resolution with deterministic environment (AXET-fc90be9b / 0a5e21b3)
// ---------------------------------------------------------------------------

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
  // Minimal deterministic environment; never inherit an attacker-controlled PATH.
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

// ---------------------------------------------------------------------------
// Archive validation (AXET-f710c812, AXET-d23d5e27)
// ---------------------------------------------------------------------------

function hasTraversalSegment(name: string): boolean {
  return name.split(/[\\/]/).some((seg) => seg === '..');
}

function assertSafeEntryName(name: string): void {
  if (!name) throw new Error('Entrada de archive com nome vazio.');
  if (name.includes('\0')) throw new Error(`Entrada de archive contém NUL: ${JSON.stringify(name)}`);
  if (name.includes('\\')) throw new Error(`Entrada de archive contém backslash: ${name}`);
  if (name.startsWith('/') || /^[A-Za-z]:[\\/]/.test(name)) {
    throw new Error(`Entrada de archive com caminho absoluto: ${name}`);
  }
  if (hasTraversalSegment(name)) {
    throw new Error(`Entrada de archive com travessia de diretório (..): ${name}`);
  }
}

/**
 * Validates the archive listing BEFORE extraction:
 * - rejects absolute paths, backslashes, NUL bytes and `..` segments,
 * - parses the mode token's FIRST character from `tar -tzvf` output and
 *   allows only regular files (`-`) and directories (`d`) — no links or
 *   special types (AXET-d23d5e27: no brittle `' -> '` heuristics),
 * - verifies containment via path.resolve + path.relative.
 */
function validateTarListing(packFilePath: string, destDir: string): void {
  const listing = runTar(['-tzvf', packFilePath]);
  const destReal = path.resolve(destDir);
  for (const line of listing.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const firstToken = trimmed.split(/\s+/)[0] ?? '';
    const modeChar = firstToken.charAt(0);
    if (modeChar !== '-' && modeChar !== 'd') {
      throw new Error(
        `Entrada de archive com tipo não permitido (mode '${modeChar}'): ${trimmed}`
      );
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

/** Post-extraction defense-in-depth walk: no symlinks/special files, realpath containment. */
function validateExtractedTree(dir: string): void {
  const rootReal = fs.realpathSync(dir);
  const walk = (current: string) => {
    for (const entry of fs.readdirSync(current)) {
      const full = path.join(current, entry);
      const st = fs.lstatSync(full);
      if (st.isSymbolicLink()) {
        throw new Error(`Symlink rejeitado no plugin pack: ${full}`);
      }
      if (!st.isFile() && !st.isDirectory()) {
        throw new Error(`Tipo de arquivo não permitido no plugin pack: ${full}`);
      }
      const real = fs.realpathSync(full);
      const rel = path.relative(rootReal, real);
      if (rel.startsWith('..') || path.isAbsolute(rel)) {
        throw new Error(`Entrada extraída escapa do diretório de destino: ${full}`);
      }
      if (st.isDirectory()) walk(full);
    }
  };
  walk(dir);
}

// ---------------------------------------------------------------------------
// Install
// ---------------------------------------------------------------------------

export function installPluginPack({
  projectRoot,
  packFilePath,
  expectedSha256,
  expectedPluginId,
  packSignatureB64,
  pluginsDir,
}: InstallPluginPackArgs): InstalledPlugin {
  // 1. Policy gate: refuse installs unless trusted publisher keys are configured.
  const trustedKeys = readTrustedPluginPublisherKeys(projectRoot);

  // 2. Validate caller-declared plugin id.
  const pluginId = String(expectedPluginId || '').trim();
  if (!pluginId || pluginId.length > 64 || !PLUGIN_ID_RE.test(pluginId)) {
    throw new Error('pluginId inválido (esperado ^[a-z0-9][a-z0-9_-]{0,63}$).');
  }

  // 3. Require a signature.
  const signature = String(packSignatureB64 || '').trim();
  if (!signature || signature.length > SIGNATURE_B64_MAX_LEN) {
    throw new Error(
      `packSignatureB64 é obrigatório (máx. ${SIGNATURE_B64_MAX_LEN} caracteres).`
    );
  }

  if (!fs.existsSync(packFilePath)) {
    throw new Error('Plugin pack não encontrado.');
  }

  // 4. Hash (streamed) + optional caller-provided sha256 cross-check.
  const actual = sha256File(packFilePath);
  if (expectedSha256 && normalizeSha256(actual) !== normalizeSha256(expectedSha256)) {
    throw new Error('SHA256 do pack não confere.');
  }

  // 5. Verify signature bound to sha256 + pluginId (context rw-plugin-pack-v1).
  verifyPackSignatureOrThrow({
    sha256Hex: actual,
    expectedPluginId: pluginId,
    packSignatureB64: signature,
    trustedKeys,
  });

  // 6. Allowlist policy.
  enforcePolicyAllowlist(pluginId);

  const pluginsRoot = getPluginsDir(projectRoot, pluginsDir);
  fs.mkdirSync(pluginsRoot, { recursive: true });

  const stageDir = path.join(pluginsRoot, `.stage-${Date.now()}-${crypto.randomUUID()}`);
  fs.mkdirSync(stageDir, { recursive: true });

  try {
    // 7. Pre-extraction listing validation (tar-slip defense).
    validateTarListing(packFilePath, stageDir);

    // Expect pack root contains manifest.json at top-level.
    // Safer flags: no owner/permission preservation, keep existing files.
    runTar([
      '-xzf',
      packFilePath,
      '-C',
      stageDir,
      '--no-same-owner',
      '--no-same-permissions',
      '--keep-old-files',
    ]);

    // 8. Post-extraction walk validation (defense-in-depth).
    validateExtractedTree(stageDir);

    const manifestPath = path.join(stageDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      throw new Error('manifest.json não encontrado na raiz do pack (esperado na raiz do .tar.gz)');
    }

    // 9. Bounded manifest read (AXET-dbf73c53).
    const manifestStat = fs.statSync(manifestPath);
    if (!manifestStat.isFile() || manifestStat.size > MANIFEST_MAX_BYTES) {
      throw new Error(`manifest.json inválido ou grande demais (máx. ${MANIFEST_MAX_BYTES} bytes).`);
    }

    const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    if (!isPluginManifestV1(raw)) {
      throw new Error('manifest.json inválido (manifestVersion=1)');
    }

    // 10. Manifest id must match the signed/expected plugin id.
    if (raw.id !== pluginId) {
      throw new Error(`ID do manifesto (${raw.id}) não confere com o pluginId assinado (${pluginId}).`);
    }

    const destDir = path.join(pluginsRoot, raw.id);
    if (fs.existsSync(destDir)) {
      fs.rmSync(destDir, { recursive: true, force: true });
    }

    fs.renameSync(stageDir, destDir);

    const installed = loadInstalledPlugins({ projectRoot, pluginsDir }).find((p) => p.id === raw.id);
    if (!installed) {
      throw new Error('Falha ao instalar plugin (não apareceu no scan após mover).');
    }
    return installed;
  } catch (err) {
    // cleanup stage
    try {
      if (fs.existsSync(stageDir)) fs.rmSync(stageDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup failure
    }
    throw err;
  }
}
