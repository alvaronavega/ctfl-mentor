import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';

export type EnsureTtsPackInstalledArgs = {
  projectRoot: string;
  packUrl?: string;
  expectedSha256?: string;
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

export async function ensureTtsPackInstalled({
  projectRoot,
  packUrl,
  expectedSha256,
}: EnsureTtsPackInstalledArgs): Promise<{ installed: boolean; sha256?: string }> {
  if (hasTtsModelsInstalled(projectRoot)) return { installed: false };
  if (!packUrl) return { installed: false };

  const tmpDir = path.join(projectRoot, '.tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpPack = path.join(tmpDir, `tts-pack-${Date.now()}-${crypto.randomUUID()}.tar.gz`);

  const res = await fetch(packUrl, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`Falha ao baixar TTS pack: HTTP ${res.status}`);
  }
  const ab = await res.arrayBuffer();
  fs.writeFileSync(tmpPack, Buffer.from(ab));

  const sha256 = sha256File(tmpPack);
  if (expectedSha256 && normalizeSha256(sha256) !== normalizeSha256(expectedSha256)) {
    fs.rmSync(tmpPack, { force: true });
    throw new Error(`SHA256 do TTS pack não confere. esperado=${expectedSha256} atual=${sha256}`);
  }

  const dest = path.join(projectRoot, 'local-models');
  fs.mkdirSync(dest, { recursive: true });

  try {
    execFileSync('tar', ['-xf', tmpPack, '-C', dest], { stdio: 'ignore' });
  } finally {
    fs.rmSync(tmpPack, { force: true });
  }

  return { installed: true, sha256 };
}
