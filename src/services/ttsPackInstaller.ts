import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AssetsManifestV1 } from './assetsManifest';
import { isAssetsManifestV1, pickCompatiblePack } from './assetsManifestClient';

export type EnsureTtsPackInstalledArgs = {
  projectRoot: string;
  appVersion: string;
  assetsManifestUrl?: string;
  packId?: string;
};

function normalizeSha256(x: string) {
  return x.trim().toLowerCase().replace(/^sha256:/, '');
}

function sha256File(filePath: string): string {
  // Streamed chunked hash (avoids reading the whole pack into memory).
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

function hasTtsModelsInstalled(projectRoot: string): boolean {
  const kokoro = path.join(projectRoot, 'local-models', 'hf', 'onnx-community', 'Kokoro-82M-v1.0-ONNX');
  const piper = path.join(projectRoot, 'local-models', 'hf', 'diffusionstudio', 'piper-voices');
  return fs.existsSync(kokoro) && fs.existsSync(piper);
}

async function fetchManifest(url: string): Promise<AssetsManifestV1> {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Falha ao baixar assets-manifest: HTTP ${res.status}`);
  const data = (await res.json()) as any;
  if (!isAssetsManifestV1(data)) throw new Error('assets-manifest inválido');
  return data;
}

export async function ensureTtsPackInstalled({
  projectRoot,
  appVersion,
  assetsManifestUrl,
  packId = 'tts-pack',
}: EnsureTtsPackInstalledArgs): Promise<{ installed: boolean; sha256?: string; packUrl?: string }> {
  if (hasTtsModelsInstalled(projectRoot)) return { installed: false };
  if (!assetsManifestUrl) return { installed: false };

  const manifest = await fetchManifest(assetsManifestUrl);
  const pack = pickCompatiblePack({ manifest, packId, appVersion });
  if (!pack) {
    throw new Error(`Nenhum pack compatível encontrado para ${packId} (app ${appVersion}).`);
  }

  const tmpDir = path.join(projectRoot, '.tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpPack = path.join(tmpDir, `${packId}-${Date.now()}-${crypto.randomUUID()}.tar.gz`);

  const res = await fetch(pack.url, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`Falha ao baixar pack ${packId}: HTTP ${res.status}`);
  }
  const ab = await res.arrayBuffer();
  fs.writeFileSync(tmpPack, Buffer.from(ab));

  const sha256 = sha256File(tmpPack);
  if (pack.sha256 && normalizeSha256(sha256) !== normalizeSha256(pack.sha256)) {
    fs.rmSync(tmpPack, { force: true });
    throw new Error(`SHA256 do pack não confere. esperado=${pack.sha256} atual=${sha256}`);
  }

  const dest = path.join(projectRoot, 'local-models');
  fs.mkdirSync(dest, { recursive: true });

  try {
    // Deterministic tar resolution + minimal env (no PATH inheritance), and a
    // pre-extraction listing validation to block tar-slip style traversal.
    const { runTar, validateTarListingForTest } = await import('./safeTar');
    validateTarListingForTest(tmpPack, dest);
    runTar(['-xf', tmpPack, '-C', dest, '--no-same-owner', '--no-same-permissions']);
  } finally {
    fs.rmSync(tmpPack, { force: true });
  }

  return { installed: true, sha256, packUrl: pack.url };
}
