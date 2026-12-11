import crypto from 'node:crypto';
import type { Database } from '../db/contracts';

export interface PublishResult {
  publishedVersionId: string;
  previousActiveVersionId: string | null;
}

export async function getActiveSyllabusVersionId(db: Database): Promise<string | null> {
  const row = await db.get(
    'SELECT id FROM syllabus_versions WHERE status = ? ORDER BY published_at DESC LIMIT 1',
    ['active']
  );
  return row?.id ? String(row.id) : null;
}

export async function publishSyllabusVersion(db: Database, versionId: string): Promise<PublishResult> {
  const existing = await db.get('SELECT id, status FROM syllabus_versions WHERE id = ?', [versionId]);
  if (!existing) throw new Error('Versão não encontrada');

  const now = Date.now();
  const previous = await getActiveSyllabusVersionId(db);

  if (previous && previous !== versionId) {
    await db.run('UPDATE syllabus_versions SET status = ? WHERE id = ?', ['archived', previous]);
  }
  await db.run('UPDATE syllabus_versions SET status = ?, published_at = ? WHERE id = ?', [
    'active',
    now,
    versionId,
  ]);

  return { publishedVersionId: versionId, previousActiveVersionId: previous };
}

export async function computeVersionFingerprint(db: Database, versionId: string): Promise<string> {
  const rows = await db.all('SELECT id, revision_hash FROM syllabus_items WHERE version_id = ? ORDER BY id', [versionId]);
  const compact = rows.map((r: any) => `${r.id}:${r.revision_hash}`).join('|');
  return crypto.createHash('sha256').update(compact).digest('hex');
}
