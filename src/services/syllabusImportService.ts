import crypto from 'node:crypto';

import type { Database } from '../db/contracts';

export type SyllabusImportStatus = 'created' | 'extracted' | 'preview_ready' | 'applied' | 'failed';

export interface SyllabusImportJob {
  id: string;
  status: SyllabusImportStatus;
  provider?: string;
  model?: string;
  pdfName?: string;
  pdfSha256?: string;
  extractedText?: string;
  extractedJson?: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SyllabusExtractedDoc {
  version: string;
  items: Array<{
    id: string;
    type: 'module' | 'lesson' | 'objective' | 'question';
    title?: string;
    parentId?: string;
    sortOrder?: number;
    payload: any;
  }>;
}

export function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function stableJsonHash(payload: any): string {
  const text = JSON.stringify(payload);
  return sha256Hex(text);
}

export async function createSyllabusImportJob(
  db: Database,
  input: { pdfName: string; pdfBytes: Buffer; extractedText: string }
): Promise<SyllabusImportJob> {
  const now = Date.now();
  const id = `${now}-${crypto.randomBytes(6).toString('hex')}`;
  const pdfSha256 = sha256Hex(input.pdfBytes);

  await db.run(
    `INSERT INTO syllabus_import_jobs
      (id, status, pdf_name, pdf_sha256, extracted_text, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, 'created', input.pdfName, pdfSha256, input.extractedText, now, now]
  );

  const row = await db.get('SELECT * FROM syllabus_import_jobs WHERE id = ?', [id]);
  return mapJobRow(row);
}

export async function saveExtractedJson(
  db: Database,
  jobId: string,
  payload: SyllabusExtractedDoc,
  meta?: { provider?: string; model?: string }
): Promise<SyllabusImportJob> {
  const now = Date.now();
  await db.run(
    `UPDATE syllabus_import_jobs
     SET status = ?, provider = ?, model = ?, extracted_json = ?, updated_at = ?
     WHERE id = ?`,
    ['extracted', meta?.provider || null, meta?.model || null, JSON.stringify(payload), now, jobId]
  );
  const row = await db.get('SELECT * FROM syllabus_import_jobs WHERE id = ?', [jobId]);
  return mapJobRow(row);
}

export async function getImportJob(db: Database, jobId: string): Promise<SyllabusImportJob | null> {
  const row = await db.get('SELECT * FROM syllabus_import_jobs WHERE id = ?', [jobId]);
  return row ? mapJobRow(row) : null;
}

export async function applySyllabusImport(db: Database, jobId: string): Promise<{ versionId: string }> {
  const job = await getImportJob(db, jobId);
  if (!job) throw new Error('Job não encontrado');
  if (!job.extractedJson) throw new Error('Job sem JSON extraído');

  const doc: SyllabusExtractedDoc = JSON.parse(job.extractedJson);
  if (!doc?.version || !Array.isArray(doc.items)) throw new Error('JSON extraído inválido');

  const now = Date.now();
  const versionId = `${now}-${crypto.randomBytes(6).toString('hex')}`;

  await db.run(
    `INSERT INTO syllabus_versions (id, version_str, pdf_sha256, status, created_at, published_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [versionId, doc.version, job.pdfSha256 || '', 'draft', now, null]
  );

  for (const item of doc.items) {
    const payloadJson = JSON.stringify(item.payload ?? {});
    const revisionHash = stableJsonHash(item);
    await db.run(
      `INSERT OR REPLACE INTO syllabus_items
        (id, version_id, type, title, parent_id, sort_order, revision_hash, payload_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        versionId,
        item.type,
        item.title || null,
        item.parentId || null,
        typeof item.sortOrder === 'number' ? item.sortOrder : null,
        revisionHash,
        payloadJson,
        now,
        now,
      ]
    );
  }

  await db.run(`UPDATE syllabus_import_jobs SET status = ?, updated_at = ? WHERE id = ?`, [
    'applied',
    Date.now(),
    jobId,
  ]);

  return { versionId };
}

function mapJobRow(row: any): SyllabusImportJob {
  return {
    id: String(row.id),
    status: row.status as SyllabusImportStatus,
    provider: row.provider ?? undefined,
    model: row.model ?? undefined,
    pdfName: row.pdf_name ?? undefined,
    pdfSha256: row.pdf_sha256 ?? undefined,
    extractedText: row.extracted_text ?? undefined,
    extractedJson: row.extracted_json ?? undefined,
    error: row.error ?? undefined,
    createdAt: Number(row.created_at) || 0,
    updatedAt: Number(row.updated_at) || 0,
  };
}
