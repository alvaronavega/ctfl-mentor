import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function main() {
  const tag = process.env.GITHUB_REF_NAME || process.env.TAG_NAME || '';
  const owner = process.env.GITHUB_REPOSITORY ? process.env.GITHUB_REPOSITORY.split('/')[0] : '';
  const repo = process.env.GITHUB_REPOSITORY ? process.env.GITHUB_REPOSITORY.split('/')[1] : '';

  if (!tag) throw new Error('Missing tag name (GITHUB_REF_NAME/TAG_NAME).');
  if (!owner || !repo) throw new Error('Missing GITHUB_REPOSITORY.');

  const packPath = path.resolve('packs/tts-pack.tar.gz');
  if (!fs.existsSync(packPath)) throw new Error('packs/tts-pack.tar.gz not found');

  const sha = sha256File(packPath);
  const packVersion = tag.replace(/^v/, '');

  const manifest = {
    manifestVersion: 1,
    generatedAt: new Date().toISOString(),
    packs: [
      {
        id: 'tts-pack',
        version: packVersion,
        url: `https://github.com/${owner}/${repo}/releases/download/${tag}/tts-pack.tar.gz`,
        sha256: sha,
        appRange: `>=${packVersion} <${packVersion.split('.')[0]}.${Number(packVersion.split('.')[1] || 0) + 1}.0`,
      },
    ],
  };

  fs.writeFileSync('packs/assets-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  console.log('packs/assets-manifest.json');
}

try {
  main();
} catch (err) {
  console.error(err?.stack || err?.message || String(err));
  process.exit(1);
}
