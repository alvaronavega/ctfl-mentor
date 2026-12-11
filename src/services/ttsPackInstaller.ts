import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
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

function sha256File(filePath: string) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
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
    execFileSync('tar', ['-xf', tmpPack, '-C', dest], { stdio: 'ignore' });
  } finally {
    fs.rmSync(tmpPack, { force: true });
  }

  return { installed: true, sha256, packUrl: pack.url };
}
