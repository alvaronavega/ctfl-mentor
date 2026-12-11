import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getDatabase } from '../src/db/database';
import { publishSyllabusVersion, getActiveSyllabusVersionId } from '../src/services/syllabusPublishService';

test('publishSyllabusVersion marks one active and archives previous', async () => {
  const db = await getDatabase();

  await db.run(
    'INSERT INTO syllabus_versions (id, version_str, pdf_sha256, status, created_at, published_at) VALUES (?, ?, ?, ?, ?, ?)',
    ['v1', '4.0.1', 'x', 'draft', 1, null]
  );
  await db.run(
    'INSERT INTO syllabus_versions (id, version_str, pdf_sha256, status, created_at, published_at) VALUES (?, ?, ?, ?, ?, ?)',
    ['v2', '4.0.2', 'y', 'draft', 2, null]
  );

  const first = await publishSyllabusVersion(db, 'v1');
  assert.equal(first.publishedVersionId, 'v1');
  assert.equal(await getActiveSyllabusVersionId(db), 'v1');

  const second = await publishSyllabusVersion(db, 'v2');
  assert.equal(second.publishedVersionId, 'v2');
  assert.equal(second.previousActiveVersionId, 'v1');
  assert.equal(await getActiveSyllabusVersionId(db), 'v2');

  const archived = await db.get('SELECT status FROM syllabus_versions WHERE id = ?', ['v1']);
  assert.equal(archived.status, 'archived');
});
