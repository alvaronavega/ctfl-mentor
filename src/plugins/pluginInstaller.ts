import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import type { InstalledPlugin, PluginManifestV1 } from './contracts';
import { getPluginsDir, loadInstalledPlugins } from './pluginLoader';

export type InstallPluginPackArgs = {
  projectRoot: string;
  packFilePath: string;
  /**
   * Base64-encoded Ed25519 signature over the string:
   * "rw-plugin-pack-v1\nsha256:<hex>\npluginId:<id>".
   * This signature must validate against at least one configured trusted public key.
   */
  packSignatureB64: string;
  /**
   * The expected plugin id for this pack. This is security-relevant and is included
   * in the signed message and used for policy enforcement prior to extraction.
   */
  expectedPluginId: string;
  pluginsDir?: string;
};

function normalizeSha256Hex(x: string) {
  // SECURITY: accept only a canonical sha256 hex digest (64 hex chars), no prefixes.
  // This prevents signature message ambiguity/canonicalization mismatches across tooling.
  const v = (x || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(v)) {
    throw new Error('packSha256Hex inválido: esperado sha256 hex com 64 caracteres (sem prefixo).');
  }
  return v;
}

function sha256FileHex(filePath: string) {
  const h = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.allocUnsafe(1024 * 1024); // 1 MiB chunk
    while (true) {
      const n = fs.readSync(fd, buf, 0, buf.length, null);
      if (!n) break;
      h.update(buf.subarray(0, n));
    }
    return h.digest('hex');
  } finally {
    try {
      fs.closeSync(fd);
    } catch {
      // ignore
    }
  }
}

const TRUSTED_PLUGIN_KEYS_SUBDIR = path.join('.rw', 'trusted-plugin-keys');
const MAX_TRUSTED_KEYS_ENV_LEN = 32_768;
const MAX_TRUSTED_KEY_FILE_BYTES = 16_384;

function readTrustedPluginPublisherKeys(projectRoot: string): string[] {
  // Comma-separated list of PEM-encoded public keys, or file paths prefixed with "file:".
  // SECURITY: file: entries are restricted to an allowlisted directory under the project root.
  // Additional hardening: only allow loading simple *.pem basenames (no subdirectories) to reduce file-read primitives.
  const raw = process.env.RW_TRUSTED_PLUGIN_PUBLISHER_KEYS;
  if (!raw) return [];

  if (raw.length > MAX_TRUSTED_KEYS_ENV_LEN) {
    throw new Error('RW_TRUSTED_PLUGIN_PUBLISHER_KEYS excede o tamanho máximo permitido.');
  }

  const baseDir = path.resolve(projectRoot, TRUSTED_PLUGIN_KEYS_SUBDIR);

  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((k) => {
      if (k.startsWith('file:')) {
        const rel = k.slice('file:'.length).trim();
        if (!rel) throw new Error('Entrada file: vazia em RW_TRUSTED_PLUGIN_PUBLISHER_KEYS.');

        // Only allow basenames like "publisher.pem" (no separators / traversal / nested dirs).
        const base = path.basename(rel);
        if (base !== rel) {
          throw new Error('Entrada file: inválida: subdiretórios não são permitidos para chaves confiáveis.');
        }
        if (!/^[a-zA-Z0-9._-]+\.pem$/i.test(base)) {
          throw new Error('Entrada file: inválida: esperado nome de arquivo .pem (apenas [a-zA-Z0-9._-]).');
        }

        const candidate = path.resolve(baseDir, base);

        let realBase: string;
        try {
          realBase = fs.realpathSync(baseDir);
        } catch {
          realBase = baseDir;
        }

        let st: fs.Stats;
        try {
          st = fs.lstatSync(candidate);
        } catch {
          throw new Error(`Chave confiável não encontrada: ${base}`);
        }
        if (st.isSymbolicLink()) {
          throw new Error('Chaves confiáveis via symlink não são permitidas.');
        }
        if (!st.isFile()) {
          throw new Error('Chaves confiáveis devem apontar para um arquivo regular.');
        }
        if (st.size > MAX_TRUSTED_KEY_FILE_BYTES) {
          throw new Error('Arquivo de chave confiável excede o tamanho máximo permitido.');
        }

        const realFile = fs.realpathSync(candidate);
        const baseWithSep = realBase.endsWith(path.sep) ? realBase : realBase + path.sep;
        if (!(realFile === realBase || realFile.startsWith(baseWithSep))) {
          throw new Error('Caminho de chave confiável fora do diretório permitido.');
        }

        return fs.readFileSync(realFile, 'utf-8');
      }
      return k;
    });
}

function verifyPackSignatureOrThrow(
  projectRoot: string,
  packSha256Hex: string,
  expectedPluginId: string,
  signatureB64: string
) {
  const keys = readTrustedPluginPublisherKeys(projectRoot);
  if (!keys.length) {
    throw new Error(
      'Instalação de plugin pack desabilitada: nenhuma chave pública confiável configurada (defina RW_TRUSTED_PLUGIN_PUBLISHER_KEYS).'
    );
  }

  assertValidPluginId(expectedPluginId);

  const sig = Buffer.from((signatureB64 || '').trim(), 'base64');
  if (!sig.length) {
    throw new Error('packSignatureB64 é obrigatório para instalar packs de plugin com segurança.');
  }

  // SECURITY: bind the signature to a stable context string to avoid cross-protocol signature reuse,
  // and include the security-relevant plugin id used for policy decisions.
  const msg = Buffer.from(
    `rw-plugin-pack-v1\nsha256:${normalizeSha256Hex(packSha256Hex)}\npluginId:${expectedPluginId}`,
    'utf-8'
  );

  for (const pem of keys) {
    try {
      // Ed25519 is selected via key type; pass null as digest.
      if (crypto.verify(null, msg, pem, sig)) return;
    } catch {
      // ignore bad key material and try next
    }
  }
  throw new Error('Assinatura do pack inválida (não confere com nenhuma chave pública confiável).');
}

function parseAllowedPluginIdsFromEnv(): Set<string> {
  // Comma-separated allowlist of plugin ids permitted for installation.
  // If unset/empty, installation is blocked unless RW_ALLOW_ALL_SIGNED_PLUGINS=true.
  const raw = (process.env.RW_ALLOWED_PLUGIN_IDS || '').trim();
  const ids = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const set = new Set<string>();
  for (const id of ids) {
    assertValidPluginId(id);
    set.add(id);
  }
  return set;
}

function assertPluginIdAllowedOrThrow(pluginId: string) {
  const allowAll = (process.env.RW_ALLOW_ALL_SIGNED_PLUGINS || '').trim().toLowerCase() === 'true';
  const allowed = parseAllowedPluginIdsFromEnv();

  if (allowAll) return;

  if (!allowed.size) {
    throw new Error(
      'Instalação de plugin pack desabilitada por política: defina RW_ALLOWED_PLUGIN_IDS (allowlist) ou use RW_ALLOW_ALL_SIGNED_PLUGINS=true para permitir qualquer plugin assinado.'
    );
  }

  if (!allowed.has(pluginId)) {
    throw new Error(
      `Instalação bloqueada por política: plugin id "${pluginId}" não está na allowlist (RW_ALLOWED_PLUGIN_IDS).`
    );
  }
}

function assertValidPluginId(id: string) {
  // Keep conservative: directory name only, no traversal, no hidden segments.
  // If you need scoped ids later, adjust intentionally.
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id)) {
    throw new Error('Plugin id inválido. Use apenas [a-z0-9_-] (1-64 chars).');
  }
}

function ensureDirEmpty(dir: string) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
}

function walkDirSync(root: string, visitor: (absPath: string, st: fs.Stats) => void) {
  const stack: string[] = [root];
  while (stack.length) {
    const cur = stack.pop() as string;
    const st = fs.lstatSync(cur);
    visitor(cur, st);
    if (st.isDirectory()) {
      const names = fs.readdirSync(cur);
      for (const name of names) {
        stack.push(path.join(cur, name));
      }
    }
  }
}

function assertSafeExtractedTreeOrThrow(destDir: string) {
  const resolvedDest = path.resolve(destDir);
  let realDest: string;
  try {
    realDest = fs.realpathSync(resolvedDest);
  } catch {
    realDest = resolvedDest;
  }
  const destWithSep = realDest.endsWith(path.sep) ? realDest : realDest + path.sep;

  walkDirSync(resolvedDest, (absPath, st) => {
    // Reject symlinks outright.
    if (st.isSymbolicLink()) {
      throw new Error('Pack contém symlink; instalação bloqueada por segurança.');
    }
    // Reject anything that is not a regular file or directory (devices, fifos, sockets, etc.).
    if (!(st.isFile() || st.isDirectory())) {
      throw new Error('Pack contém tipos de arquivo especiais; instalação bloqueada por segurança.');
    }

    // Ensure the real path stays within destDir (defense-in-depth against traversal via odd FS semantics).
    let rp: string;
    try {
      rp = fs.realpathSync(absPath);
    } catch {
      return;
    }

    if (!(rp === realDest || rp.startsWith(destWithSep))) {
      throw new Error('Pack tentou escrever fora do diretório de destino; instalação bloqueada por segurança.');
    }
  });
}

function parseTarTzvfTypeChar(line: string): string | null {
  // tar -tzvf output is typically: "-rw-r--r-- user/group size date time path"
  // We only trust the first whitespace-delimited token and its first character.
  const l = (line || '').trim();
  if (!l) return null;
  const firstToken = l.split(/\s+/, 1)[0] || '';
  if (!firstToken) return null;
  const c = firstToken[0];
  return c || null;
}

const TAR_ENV: Record<string, string> = {
  ...Object.fromEntries(Object.entries(process.env).filter(([, v]) => typeof v === 'string')),
  PATH: '/usr/sbin:/usr/bin:/sbin:/bin',
};

const TAR_CANDIDATES = ['/usr/bin/tar', '/bin/tar', '/usr/local/bin/tar'];

function resolveTarBinOrThrow(): string {
  for (const p of TAR_CANDIDATES) {
    try {
      const st = fs.statSync(p);
      if (st.isFile()) return p;
    } catch {
      // try next
    }
  }
  throw new Error('Dependência ausente: não encontrei o binário tar em caminhos conhecidos.');
}

const TAR_BIN = resolveTarBinOrThrow();

function safeExtractTarGzToDir(tarGzPath: string, destDir: string) {
  // Defense in depth against tar-slip and link/special-file tricks:
  // 1) list entries (tar -tzf)
  // 2) reject absolute paths, traversal, windows drive paths, NUL, and backslashes
  // 3) reject links and special file types using tar -tzvf mode token parsing
  // 4) extract with tar using flags that reduce special file handling
  // 5) post-extraction walk: reject symlinks/special types and ensure realpaths stay within destDir
  const list = execFileSync(TAR_BIN, ['-tzf', tarGzPath], { encoding: 'utf-8', cwd: process.cwd(), env: TAR_ENV });
  const entries = list
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!entries.length) throw new Error('Pack vazio ou inválido (sem entradas no tar).');

  const bad: string[] = [];
  const resolvedDest = path.resolve(destDir);

  for (const e of entries) {
    // tar lists paths with forward slashes; still reject backslashes explicitly.
    if (e.includes('\\')) bad.push(e);

    const p = e.replace(/\\/g, '/');
    if (!p || p === '.' || p.startsWith('././')) bad.push(e);
    if (p.startsWith('/') || /^[a-zA-Z]:\//.test(p)) bad.push(e);
    if (p.includes('\u0000') || p.includes('\0') || p.includes('\x00')) bad.push(e);

    // Reject any traversal segments (not just substring '..').
    const segments = p.split('/').filter(Boolean);
    if (segments.some((seg) => seg === '..')) bad.push(e);

    // Ensure the normalized resolved path stays within destDir.
    const resolvedEntry = path.resolve(resolvedDest, p);
    const rel = path.relative(resolvedDest, resolvedEntry);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) bad.push(e);
  }

  if (bad.length) {
    throw new Error(
      `Pack contém caminhos perigosos (tar-slip): ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? '…' : ''}`
    );
  }

  // Parse listing where the first token is the mode string.
  const verbose = execFileSync(TAR_BIN, ['-tzvf', tarGzPath], { encoding: 'utf-8', cwd: process.cwd(), env: TAR_ENV });
  const disallowedTypeLines = verbose
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => {
      const typeChar = parseTarTzvfTypeChar(l);
      if (!typeChar) return true;
      return typeChar !== '-' && typeChar !== 'd';
    });
  if (disallowedTypeLines.length) {
    throw new Error('Pack contém links ou tipos de arquivo especiais; instalação bloqueada por segurança.');
  }

  execFileSync(
    TAR_BIN,
    [
      '--extract',
      '--gzip',
      '--no-same-owner',
      '--no-same-permissions',
      '--keep-old-files',
      '--warning=no-unknown-keyword',
      '--directory',
      destDir,
      '--file',
      tarGzPath,
    ],
    { stdio: 'ignore', cwd: process.cwd(), env: TAR_ENV }
  );

  assertSafeExtractedTreeOrThrow(destDir);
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

export function installPluginPack({
  projectRoot,
  packFilePath,
  packSignatureB64,
  expectedPluginId,
  pluginsDir,
}: InstallPluginPackArgs): InstalledPlugin {
  if (!fs.existsSync(packFilePath)) {
    throw new Error(`Plugin pack não encontrado: ${packFilePath}`);
  }

  // Validate and enforce policy before extraction (defense in depth).
  assertValidPluginId(expectedPluginId);
  assertPluginIdAllowedOrThrow(expectedPluginId);

  const actualSha256Hex = sha256FileHex(packFilePath);
  verifyPackSignatureOrThrow(projectRoot, actualSha256Hex, expectedPluginId, packSignatureB64);

  const pluginsRoot = getPluginsDir(projectRoot, pluginsDir);
  fs.mkdirSync(pluginsRoot, { recursive: true });

  const stageDir = path.join(pluginsRoot, `.stage-${Date.now()}-${crypto.randomUUID()}`);
  ensureDirEmpty(stageDir);

  try {
    // Safe extraction into a stage dir; then we'll validate manifest and move into place.
    safeExtractTarGzToDir(packFilePath, stageDir);

    const manifestPath = path.join(stageDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      throw new Error('manifest.json não encontrado na raiz do pack (esperado na raiz do .tar.gz)');
    }

    const MAX_MANIFEST_JSON_BYTES = 256 * 1024; // 256 KiB
    const stManifest = fs.statSync(manifestPath);
    if (!stManifest.isFile()) {
      throw new Error('manifest.json inválido (não é um arquivo regular).');
    }
    if (stManifest.size > MAX_MANIFEST_JSON_BYTES) {
      throw new Error('manifest.json excede o tamanho máximo permitido.');
    }

    const manifestText = fs.readFileSync(manifestPath, { encoding: 'utf-8' });
    const raw = JSON.parse(manifestText);
    if (!isPluginManifestV1(raw)) {
      throw new Error('manifest.json inválido (manifestVersion=1)');
    }

    assertValidPluginId(raw.id);
    if (raw.id !== expectedPluginId) {
      throw new Error('manifest.json inválido (plugin id não confere com expectedPluginId).');
    }

    const destDir = path.join(pluginsRoot, raw.id);

    // Safer replace: reduce destructive primitives and avoid symlink/race surprises.
    const trashBase = path.join(pluginsRoot, '.trash');
    fs.mkdirSync(trashBase, { recursive: true });

    let trashDir: string | null = null;
    if (fs.existsSync(destDir)) {
      const stDest = fs.lstatSync(destDir);
      if (stDest.isSymbolicLink()) {
        throw new Error('Operação insegura: destDir é um symlink; recusei substituir.');
      }
      if (!stDest.isDirectory()) {
        throw new Error('Operação insegura: destDir existe mas não é um diretório.');
      }
      trashDir = path.join(trashBase, `plugin-${raw.id}-${Date.now()}-${crypto.randomUUID()}`);
      fs.renameSync(destDir, trashDir);
    }

    try {
      fs.renameSync(stageDir, destDir);
    } catch (e) {
      if (trashDir && fs.existsSync(trashDir) && !fs.existsSync(destDir)) {
        try {
          fs.renameSync(trashDir, destDir);
        } catch {
          // ignore rollback failure
        }
      }
      throw e;
    }

    if (trashDir && fs.existsSync(trashDir)) {
      try {
        fs.rmSync(trashDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup failure
      }
    }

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
