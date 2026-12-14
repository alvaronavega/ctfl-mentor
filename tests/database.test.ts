import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { getDatabase } from '../src/db/database';

test('usa sqlite dedicado em modo de teste e preserva o banco existente', async () => {
  assert.equal(process.env.APP_ENV, 'test');
  const temporaryDirectory = mkdtempSync(path.join(os.tmpdir(), 'ctfl-test-'));
  const originalDirectory = process.cwd();
  const sentinelPath = path.join(temporaryDirectory, 'mentor_ctfl.db');
  const sentinel = Buffer.from('banco pessoal que não deve ser tocado');
  writeFileSync(sentinelPath, sentinel);
  try {
    process.chdir(temporaryDirectory);
    const [database, concurrentDatabase] = await Promise.all([getDatabase(), getDatabase()]);
    assert.strictEqual(database, concurrentDatabase);
    await database.run('INSERT INTO progress (id, data, updated_at) VALUES (?, ?, ?)', [
      'current', '{"completedLessons":[]}', 123,
    ]);
    assert.deepEqual(await database.get('SELECT data FROM progress WHERE id = ?', ['current']), {
      data: '{"completedLessons":[]}',
    });
    assert.deepEqual(readFileSync(sentinelPath), sentinel);
  } finally {
    process.chdir(originalDirectory);
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test('cria tabelas e preserva o contrato de escrita e consulta', async () => {
  const database = await getDatabase();
  const tables = await database.all("SELECT name FROM sqlite_master WHERE type = 'table'");
  for (const name of ['progress', 'flashcards', 'interactions', 'knowledge_base', 'app_settings', 'lesson_cache', 'study_notes', 'study_reminders', 'schema_migrations']) {
    assert.ok(tables.some((row) => row.name === name), `Tabela ausente: ${name}`);
  }
  const inserted = await database.run(
    'INSERT INTO interactions (lesson_title, question, answer, timestamp) VALUES (?, ?, ?, ?)',
    ['Lição', 'Pergunta', 'Resposta', 100]
  );
  assert.equal(inserted.changes, 1);
  assert.ok(inserted.lastID > 0);
  assert.equal((await database.get('SELECT answer FROM interactions WHERE id = ?', [inserted.lastID])).answer, 'Resposta');
  assert.equal((await database.run('DELETE FROM interactions WHERE id = ?', [inserted.lastID])).changes, 1);
});

test('processo de teste não lê nem altera banco pessoal no diretório de execução', () => {
  const temporaryDirectory = mkdtempSync(path.join(os.tmpdir(), 'ctfl-child-'));
  const sentinelPath = path.join(temporaryDirectory, 'mentor_ctfl.db');
  const sentinel = Buffer.from('dados que não são um banco SQLite');
  const modulePath = pathToFileURL(path.resolve('src/db/database.ts')).href;
  writeFileSync(sentinelPath, sentinel);
  const hash = (buffer: Buffer) => createHash('sha256').update(buffer).digest('hex');
  try {
    const program = `import { getDatabase } from ${JSON.stringify(modulePath)}; const db = await getDatabase(); await db.run('INSERT INTO progress (id, data, updated_at) VALUES (?, ?, ?)', ['test', '{}', 1]);`;
    const result = spawnSync(
      process.execPath,
      ['--import', 'tsx', '--input-type=module', '-e', program],
      {
        cwd: temporaryDirectory,
        env: {
          ...process.env,
          APP_ENV: 'test',
          TEST_DB_PATH: path.join(temporaryDirectory, '.tmp', 'mentor_ctfl.test.db'),
          RESET_TEST_DB: '1',
        },
        encoding: 'utf8',
      }
    );
    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(sentinelPath));
    assert.equal(hash(readFileSync(sentinelPath)), hash(sentinel));
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
