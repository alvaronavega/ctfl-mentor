import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import dns from 'node:dns/promises';
import net from 'node:net';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import type { AssetsManifestV1 } from './assetsManifest';
import { isAssetsManifestV1, pickCompatiblePack } from './assetsManifestClient';

function normalizeEd25519PublicKeyFromEnv(raw: string): string {
  const v = raw.trim();
  if (!v) throw new Error('ASSETS_MANIFEST_PUBLIC_KEY vazio');

  // Accept either raw base64 (32 bytes) or ed25519:<base64>
  const base64 = v.replace(/^ed25519:/i, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(base64)) {
    throw new Error('ASSETS_MANIFEST_PUBLIC_KEY inválido (esperado base64)');
  }
  return base64;
}

function parseDetachedSignatureHeader(h: string): Buffer {
  const v = h.trim();
  if (!v) throw new Error('assinatura vazia');
  const base64 = v.replace(/^ed25519:/i, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(base64)) {
    throw new Error('assinatura inválida (esperado base64)');
  }
  const sig = Buffer.from(base64, 'base64');
  if (sig.length !== 64) throw new Error('assinatura inválida (tamanho inesperado)');
  return sig;
}

function verifyManifestSignature(args: {
  body: Buffer;
  signature: Buffer;
  publicKeyBase64: string;
}): { ok: true } | { ok: false; reason: string } {
  const { body, signature, publicKeyBase64 } = args;

  let rawKey: Buffer;
  try {
    rawKey = Buffer.from(publicKeyBase64, 'base64');
  } catch {
    return { ok: false, reason: 'ASSETS_MANIFEST_PUBLIC_KEY inválido (base64 malformado)' };
  }

  if (rawKey.length !== 32) {
    return { ok: false, reason: 'ASSETS_MANIFEST_PUBLIC_KEY inválido (esperado 32 bytes após base64 decode)' };
  }

  // SubjectPublicKeyInfo DER prefix for Ed25519 keys:
  // 302a300506032b6570032100 || <32-byte-key>
  const publicKeyDer = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), rawKey]);

  const ok = crypto.verify(null, body, { key: publicKeyDer, format: 'der', type: 'spki' }, signature);
  if (!ok) {
    return { ok: false, reason: 'assets-manifest: assinatura inválida' };
  }

  return { ok: true };
}

export type EnsureTtsPackInstalledArgs = {
  projectRoot: string;
  appVersion: string;
  assetsManifestUrl?: string;
  packId?: string;
};

function normalizeSha256(x: string) {
  return x.trim().toLowerCase().replace(/^sha256:/, '');
}

function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const s = fs.createReadStream(filePath);

    s.on('error', reject);
    s.on('data', (chunk) => hash.update(chunk));
    s.on('end', () => resolve(hash.digest('hex')));
  });
}

function isPrivateOrLocalIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (!family) return true;

  // Normalize IPv4-mapped IPv6 ::ffff:x.x.x.x
  if (family === 6 && ip.toLowerCase().startsWith('::ffff:')) {
    const v4 = ip.slice('::ffff:'.length);
    if (net.isIP(v4) === 4) ip = v4;
  }

  if (family === 4) {
    const parts = ip.split('.').map((x) => Number.parseInt(x, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;

    // RFC1918, loopback, link-local, CGNAT, broadcast/unspecified
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 0) return true;
    if (a === 255) return true;

    return false;
  }

  // IPv6
  const lower = ip.toLowerCase();
  if (lower === '::1') return true; // loopback
  if (lower === '::') return true; // unspecified
  if (lower.startsWith('fe80:')) return true; // link-local
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique local (ULA)

  return false;
}

async function assertResolvedIpSafe(u: URL, label: string): Promise<void> {
  const host = u.hostname;

  // If hostname is already an IP literal, validate directly.
  if (net.isIP(host)) {
    if (isPrivateOrLocalIp(host)) {
      throw new Error(`${label}: IP de destino não permitida`);
    }
    return;
  }

  // Resolve A/AAAA records and fail closed if DNS fails.
  let addrs: { address: string }[];
  try {
    addrs = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error(`${label}: falha ao resolver DNS`);
  }

  if (!addrs.length) {
    throw new Error(`${label}: DNS sem endereços`);
  }

  // Reject if ANY resolved IP is private/local.
  for (const a of addrs) {
    if (isPrivateOrLocalIp(a.address)) {
      throw new Error(`${label}: resolução DNS aponta para rede interna/local`);
    }
  }

  // Defense in depth: if the host resolves to a local interface IP, block.
  const ifaces = os.networkInterfaces();
  const localIps = new Set<string>();
  for (const infos of Object.values(ifaces)) {
    for (const info of infos ?? []) {
      if (info && typeof info.address === 'string') localIps.add(info.address);
    }
  }
  for (const a of addrs) {
    if (localIps.has(a.address)) {
      throw new Error(`${label}: resolução DNS aponta para IP local`);
    }
  }
}

function readResponseBodyToBufferBounded(args: { res: Response; maxBytes: number; label: string }): Promise<Buffer> {
  const { res, maxBytes, label } = args;
  return new Promise((resolve, reject) => {
    if (!res.body) return reject(new Error(`${label}: Resposta sem body`));

    const contentLengthHeader = res.headers.get('content-length');
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > maxBytes) {
        return reject(
          new Error(`${label}: resposta excede o tamanho máximo permitido (content-length=${declared}, max=${maxBytes})`)
        );
      }
    }

    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const cleanupAndReject = (err: any) => {
      if (settled) return;
      settled = true;
      try {
        if (typeof (res.body as any)?.destroy === 'function') (res.body as any).destroy();
      } catch {
        // ignore
      }
      try {
        if (typeof res.body?.cancel === 'function') res.body.cancel();
      } catch {
        // ignore
      }
      reject(err);
    };

    const body = res.body as any;
    body.on('error', cleanupAndReject);

    body.on('data', (chunk: Buffer | Uint8Array) => {
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += b.length;
      if (total > maxBytes) {
        return cleanupAndReject(new Error(`${label}: resposta excede o tamanho máximo permitido (max=${maxBytes})`));
      }
      chunks.push(b);
    });

    body.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks, total));
    });
  });
}

function downloadToFileBounded(args: {
  res: Response;
  destPath: string;
  maxBytes: number;
}): Promise<void> {
  const { res, destPath, maxBytes } = args;
  return new Promise((resolve, reject) => {
    if (!res.body) return reject(new Error('Resposta sem body'));

    const contentLengthHeader = res.headers.get('content-length');
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > maxBytes) {
        return reject(new Error(`Pack excede o tamanho máximo permitido (content-length=${declared}, max=${maxBytes})`));
      }
    }

    const tmpPath = `${destPath}.partial`;
    const out = fs.createWriteStream(tmpPath, { flags: 'wx' });

    let downloaded = 0;
    let settled = false;

    const cleanupAndReject = (err: any) => {
      if (settled) return;
      settled = true;
      try {
        out.destroy();
      } catch {
        // ignore
      }
      try {
        if (fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
      } catch {
        // ignore
      }
      reject(err);
    };

    out.on('error', cleanupAndReject);

    const body = res.body as any;
    body.on('error', cleanupAndReject);

    body.on('data', (chunk: Buffer | Uint8Array) => {
      downloaded += chunk.length;
      if (downloaded > maxBytes) {
        try {
          if (typeof res.body?.cancel === 'function') res.body.cancel();
        } catch {
          // ignore
        }
        cleanupAndReject(new Error(`Pack excede o tamanho máximo permitido (max=${maxBytes})`));
      }
    });

    out.on('finish', () => {
      if (settled) return;
      settled = true;
      try {
        fs.renameSync(tmpPath, destPath);
      } catch (e) {
        return cleanupAndReject(e);
      }
      resolve();
    });

    body.pipe(out);
  });
}

function safeExtractTarGzToDir(tarGzPath: string, destDir: string) {
  const list = execFileSync('tar', ['-tzf', tarGzPath], { encoding: 'utf-8' });
  const entries = list
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!entries.length) throw new Error('Pack vazio ou inválido (sem entradas no tar).');

  const bad: string[] = [];
  for (const e of entries) {
    const p = e.replace(/\\/g, '/');
    if (p.startsWith('/') || /^[a-zA-Z]:\//.test(p)) bad.push(e);
    if (p.includes('..')) bad.push(e);
    if (p.includes('\0')) bad.push(e);
  }
  if (bad.length) {
    throw new Error(`Pack contém caminhos perigosos (tar-slip): ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? '…' : ''}`);
  }

  const verbose = execFileSync('tar', ['-tvzf', tarGzPath], { encoding: 'utf-8' });
  const linkLines = verbose.split(/\r?\n/).filter((l) => l.includes(' -> '));
  if (linkLines.length) {
    throw new Error('Pack contém symlinks/hardlinks; extração bloqueada por segurança.');
  }

  execFileSync(
    'tar',
    [
      '--extract',
      '--gzip',
      '--no-same-owner',
      '--no-same-permissions',
      '--warning=no-unknown-keyword',
      '--directory',
      destDir,
      '--file',
      tarGzPath,
    ],
    { stdio: 'ignore' }
  );
}

function hasTtsModelsInstalled(projectRoot: string): boolean {
  const kokoro = path.join(projectRoot, 'local-models', 'hf', 'onnx-community', 'Kokoro-82M-v1.0-ONNX');
  const piper = path.join(projectRoot, 'local-models', 'hf', 'diffusionstudio', 'piper-voices');
  return fs.existsSync(kokoro) && fs.existsSync(piper);
}

function getPinnedAssetsManifestPublicKeyBase64(): string {
  // Trust anchor MUST NOT be environment-provided.
  // Pin the Ed25519 public key(s) used to sign the assets manifest.
  //
  // Replace the placeholder below with your real base64 public key (raw 32-byte Ed25519 key).
  const KEYS: Record<string, string> = {
    default: 'REPLACE_WITH_REAL_PINNED_ED25519_PUBLIC_KEY_BASE64',
  };

  const keyIdRaw = typeof process.env.ASSETS_MANIFEST_PUBLIC_KEY_ID === 'string' ? process.env.ASSETS_MANIFEST_PUBLIC_KEY_ID : '';
  const keyId = keyIdRaw.trim() || 'default';

  const key = KEYS[keyId];
  if (!key) {
    throw new Error(`assets-manifest: ASSETS_MANIFEST_PUBLIC_KEY_ID desconhecido: ${keyId}`);
  }

  return normalizeEd25519PublicKeyFromEnv(key);
}

function assertSafeHttpsUrl(rawUrl: string, allowedHosts: Set<string>, label: string) {
  let u: URL;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new Error(`${label}: URL inválida`);
  }
  if (u.protocol !== 'https:') throw new Error(`${label}: apenas https é permitido`);
  const host = u.hostname.toLowerCase();
  if (!host || !allowedHosts.has(host)) {
    throw new Error(`${label}: host não permitido`);
  }
  return u;
}

async function fetchManifest(url: string): Promise<AssetsManifestV1> {
  // Security: the assets-manifest host allowlist must not be controllable via env.
  if (typeof process.env.ASSETS_MANIFEST_ALLOWED_HOSTS === 'string' && process.env.ASSETS_MANIFEST_ALLOWED_HOSTS.trim()) {
    console.warn('[tts-pack] ignoring ASSETS_MANIFEST_ALLOWED_HOSTS for security; using built-in allowlist');
  }
  const allowedHosts = new Set(['github.com', 'raw.githubusercontent.com']);

  const u = assertSafeHttpsUrl(url, allowedHosts, 'assets-manifest');
  await assertResolvedIpSafe(u, 'assets-manifest');

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(url, { redirect: 'error', signal: ctrl.signal });
    if (!res.ok) throw new Error(`Falha ao baixar assets-manifest: HTTP ${res.status}`);

    const sigHeader = res.headers.get('x-assets-manifest-signature');
    if (!sigHeader) {
      throw new Error('assets-manifest: header x-assets-manifest-signature ausente');
    }

    // Security: trust root must be pinned in code, not provided via environment.
    // If ASSETS_MANIFEST_PUBLIC_KEY is set, ignore it.
    if (typeof process.env.ASSETS_MANIFEST_PUBLIC_KEY === 'string' && process.env.ASSETS_MANIFEST_PUBLIC_KEY.trim()) {
      console.warn('[tts-pack] ignoring ASSETS_MANIFEST_PUBLIC_KEY for security; using pinned public key');
    }

    const publicKeyBase64 = getPinnedAssetsManifestPublicKeyBase64();

    const MAX_MANIFEST_BYTES = 1024 * 1024; // 1 MiB
    const body = await readResponseBodyToBufferBounded({ res, maxBytes: MAX_MANIFEST_BYTES, label: 'assets-manifest' });
    const signature = parseDetachedSignatureHeader(sigHeader);
    const vr = verifyManifestSignature({ body, signature, publicKeyBase64 });
    if (!vr.ok) {
      throw new Error((vr as any).reason);
    }

    let data: any;
    try {
      data = JSON.parse(body.toString('utf-8'));
    } catch {
      throw new Error('assets-manifest inválido (JSON malformado)');
    }

    if (!isAssetsManifestV1(data)) throw new Error('assets-manifest inválido');
    return data;
  } finally {
    clearTimeout(t);
  }
}

export async function ensureTtsPackInstalled({
  projectRoot,
  appVersion,
  assetsManifestUrl,
  packId = 'tts-pack',
}: EnsureTtsPackInstalledArgs): Promise<{ installed: boolean; sha256?: string; packUrl?: string }> {
  if (hasTtsModelsInstalled(projectRoot)) return { installed: false };
  if (!assetsManifestUrl) return { installed: false };

  console.log(`[tts-pack] checking manifest: ${assetsManifestUrl}`);
  const manifest = await fetchManifest(assetsManifestUrl);

  const pack = pickCompatiblePack({ manifest, packId, appVersion });
  if (!pack) {
    throw new Error(`Nenhum pack compatível encontrado para ${packId} (app ${appVersion}).`);
  }

  console.log(`[tts-pack] selected: ${pack.id}@${pack.version}`);

  const tmpDir = path.join(projectRoot, '.tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpPack = path.join(tmpDir, `${packId}-${Date.now()}-${crypto.randomUUID()}.tar.gz`);

  // Security: the pack download host allowlist must not be controllable via env.
  // Allowing ASSET_PACK_ALLOWED_HOSTS expands SSRF surface if runtime env is compromised/misconfigured.
  if (typeof process.env.ASSET_PACK_ALLOWED_HOSTS === 'string' && process.env.ASSET_PACK_ALLOWED_HOSTS.trim()) {
    console.warn('[tts-pack] ignoring ASSET_PACK_ALLOWED_HOSTS for security; using built-in allowlist');
  }
  const allowedPackHosts = new Set(['github.com', 'objects.githubusercontent.com']);

  // Validate pack URL (SSRF control)
  const packUrl = assertSafeHttpsUrl(pack.url, allowedPackHosts, 'pack');
  await assertResolvedIpSafe(packUrl, 'pack');

  if (!pack.sha256 || !pack.sha256.trim()) {
    throw new Error('Pack sem sha256 no manifest; abortando por segurança.');
  }

  console.log(`[tts-pack] downloading: ${packUrl.toString()}`);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 60_000);
  try {
    const res = await fetch(packUrl.toString(), { redirect: 'error', signal: ctrl.signal });
    if (!res.ok || !res.body) {
      throw new Error(`Falha ao baixar pack ${packId}: HTTP ${res.status}`);
    }

    const MAX_PACK_BYTES = 1024 * 1024 * 1024; // 1 GiB
    await downloadToFileBounded({ res, destPath: tmpPack, maxBytes: MAX_PACK_BYTES });
  } finally {
    clearTimeout(t);
  }

  console.log('[tts-pack] validating sha256...');
  const sha256 = await sha256File(tmpPack);
  if (normalizeSha256(sha256) !== normalizeSha256(pack.sha256)) {
    fs.rmSync(tmpPack, { force: true });
    throw new Error(`SHA256 do pack não confere. esperado=${pack.sha256} atual=${sha256}`);
  }

  const dest = path.join(projectRoot, 'local-models');
  fs.mkdirSync(dest, { recursive: true });

  console.log(`[tts-pack] extracting to: ${dest}`);
  try {
    safeExtractTarGzToDir(tmpPack, dest);
  } finally {
    fs.rmSync(tmpPack, { force: true });
  }

  console.log('[tts-pack] done');
  return { installed: true, sha256, packUrl: packUrl.toString() };
}
