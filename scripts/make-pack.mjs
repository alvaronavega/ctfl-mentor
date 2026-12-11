import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0, 0);
  return b;
}

function padOct(n, len) {
  const s = n.toString(8);
  return (s.length >= len ? s.slice(-len) : '0'.repeat(len - s.length) + s);
}

function tarHeader({ name, mode, uid, gid, size, mtime, typeflag, linkname, uname, gname }) {
  const buf = Buffer.alloc(512, 0);
  const write = (str, off, len) => {
    const b = Buffer.from(str);
    b.copy(buf, off, 0, Math.min(len, b.length));
  };

  write(name, 0, 100);
  write(padOct(mode, 7) + '\0', 100, 8);
  write(padOct(uid, 7) + '\0', 108, 8);
  write(padOct(gid, 7) + '\0', 116, 8);
  write(padOct(size, 11) + '\0', 124, 12);
  write(padOct(mtime, 11) + '\0', 136, 12);

  // checksum field initially spaces
  for (let i = 148; i < 156; i++) buf[i] = 0x20;

  write(typeflag, 156, 1);
  write(linkname || '', 157, 100);
  write('ustar\0', 257, 6);
  write('00', 263, 2);
  write(uname || 'user', 265, 32);
  write(gname || 'group', 297, 32);

  // checksum
  let sum = 0;
  for (let i = 0; i < 512; i++) sum += buf[i];
  const chk = padOct(sum, 6);
  write(chk, 148, 6);
  buf[154] = 0; // null
  buf[155] = 0x20; // space

  return buf;
}

function* walkFiles(rootDir) {
  const stack = [''];
  while (stack.length) {
    const rel = stack.pop();
    const abs = path.join(rootDir, rel);
    const st = fs.statSync(abs);
    if (st.isDirectory()) {
      const entries = fs.readdirSync(abs);
      for (const e of entries) {
        stack.push(path.join(rel, e));
      }
    } else if (st.isFile()) {
      yield { rel: rel.replaceAll('\\', '/'), abs, st };
    }
  }
}

function buildTarFromDir(rootDir, prefixInTar) {
  const chunks = [];
  for (const f of walkFiles(rootDir)) {
    const data = fs.readFileSync(f.abs);
    const name = `${prefixInTar}/${f.rel}`.replaceAll('//', '/');
    chunks.push(
      tarHeader({
        name,
        mode: 0o644,
        uid: 0,
        gid: 0,
        size: data.length,
        mtime: Math.floor(f.st.mtimeMs / 1000),
        typeflag: '0',
      })
    );
    chunks.push(data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) chunks.push(Buffer.alloc(pad, 0));
  }
  // end blocks
  chunks.push(Buffer.alloc(1024, 0));
  return Buffer.concat(chunks);
}

async function main() {
  const projectRoot = path.resolve(process.cwd());
  const packsDir = path.join(projectRoot, 'packs');
  fs.mkdirSync(packsDir, { recursive: true });

  const ttsRoot = path.join(projectRoot, 'local-models', 'hf');
  if (!fs.existsSync(ttsRoot)) {
    throw new Error('local-models/hf não existe. Rode `node scripts/download-tts-models.mjs` primeiro.');
  }

  const tar = buildTarFromDir(ttsRoot, 'hf');
  const gz = zlib.gzipSync(tar, { level: 9 });
  const outPath = path.join(packsDir, 'tts-pack.tar.gz');
  fs.writeFileSync(outPath, gz);

  const crypto = await import('node:crypto');
  const hash = crypto.createHash('sha256').update(gz).digest('hex');
  console.log(outPath);
  console.log('sha256:' + hash);
  console.log('size_bytes:' + gz.length);
}

main().catch((err) => {
  console.error(err?.stack || err?.message || String(err));
  process.exit(1);
});
