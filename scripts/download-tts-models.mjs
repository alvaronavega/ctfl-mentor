/* global console, process, fetch */
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const ROOT = path.resolve(import.meta.dirname, '..');
const HF_ROOT = path.join(ROOT, 'local-models', 'hf');

const PIPER = 'diffusionstudio/piper-voices/resolve/main';
const KOKORO = 'onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main';

const FILES = [
  `${PIPER}/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx`,
  `${PIPER}/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx.json`,
  `${PIPER}/pt/pt_BR/edresson/low/pt_BR-edresson-low.onnx`,
  `${PIPER}/pt/pt_BR/edresson/low/pt_BR-edresson-low.onnx.json`,
  `${KOKORO}/config.json`,
  `${KOKORO}/tokenizer.json`,
  `${KOKORO}/tokenizer_config.json`,
  `${KOKORO}/onnx/model_quantized.onnx`,
  `${KOKORO}/voices/pf_dora.bin`,
  `${KOKORO}/voices/pm_alex.bin`,
  `${KOKORO}/voices/pm_santa.bin`,
];

async function download(relPath) {
  const dest = path.join(HF_ROOT, ...relPath.split('/'));
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    console.log(`[ok]   ${relPath}`);
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const url = `https://huggingface.co/${relPath}`;
  const res = await fetch(url, { redirect: 'follow' });
  const type = res.headers.get('content-type') || '';
  if (!res.ok || !res.body || type.includes('text/html')) {
    throw new Error(`Falha ao baixar ${url} (HTTP ${res.status}, ${type || 'sem content-type'})`);
  }

  const tmp = `${dest}.part`;
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp));
  fs.renameSync(tmp, dest);
  console.log(`[down] ${relPath} (${(fs.statSync(dest).size / 1048576).toFixed(1)} MB)`);
}

let failed = 0;
for (const file of FILES) {
  try {
    await download(file);
  } catch (err) {
    failed += 1;
    console.error(`[erro] ${err.message}`);
  }
}

if (failed > 0) {
  console.error(`\n${failed} arquivo(s) falharam. Verifique acesso a huggingface.co e rode novamente.`);
  process.exit(1);
}
console.log('\nModelos TTS prontos em local-models/hf');
