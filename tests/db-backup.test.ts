import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { writeFileAtomically } from '../src/db/migrations';

test('writeFileAtomically writes full contents and leaves no .tmp files', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'ctfl-atomic-'));
  const target = path.join(dir, 'mentor_ctfl.db');
  try {
    writeFileAtomically(target, Buffer.from('hello'));
    assert.equal(readFileSync(target, 'utf8'), 'hello');

    writeFileAtomically(target, Buffer.from('world'));
    assert.equal(readFileSync(target, 'utf8'), 'world');

    const strayTmp = readdirSync(dir).filter((f) => f.endsWith('.tmp'));
    assert.deepEqual(strayTmp, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('backup folder can be created without affecting existing file', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'ctfl-backup-'));
  const backupsDir = path.join(dir, 'backups');
  const source = path.join(dir, 'mentor_ctfl.db');
  const original = Buffer.from('sentinel');
  writeFileSync(source, original);

  const { createDbBackupIfExists } = await import('../src/db/migrations');
  const backupPath = createDbBackupIfExists(source, backupsDir);

  try {
    assert.ok(backupPath);
    assert.equal(readFileSync(source).toString('utf8'), original.toString('utf8'));
    assert.equal(readFileSync(backupPath!).toString('utf8'), original.toString('utf8'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
