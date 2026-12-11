import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Database } from './contracts';

export interface Migration {
  id: string;
  sql: string;
}

export interface MigrationResult {
  applied: string[];
  alreadyApplied: string[];
}

export function getMigrationList(): Migration[] {
  // NOTE: embedded for now. Later we can load from a migrations/ folder.
  return [
    {
      id: '0001_init_schema',
      sql: `
        CREATE TABLE IF NOT EXISTS schema_migrations (
          id TEXT PRIMARY KEY,
          checksum TEXT NOT NULL,
          applied_at INTEGER NOT NULL
        );
      `,
    },
    {
      id: '0002_syllabus_import',
      sql: `
        CREATE TABLE IF NOT EXISTS syllabus_versions (
          id TEXT PRIMARY KEY,
          version_str TEXT NOT NULL,
          pdf_sha256 TEXT NOT NULL,
          status TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          published_at INTEGER
        );

        CREATE TABLE IF NOT EXISTS syllabus_import_jobs (
          id TEXT PRIMARY KEY,
          status TEXT NOT NULL,
          provider TEXT,
          model TEXT,
          pdf_name TEXT,
          pdf_sha256 TEXT,
          extracted_text TEXT,
          extracted_json TEXT,
          error TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS syllabus_items (
          id TEXT NOT NULL,
          version_id TEXT NOT NULL,
          type TEXT NOT NULL,
          title TEXT,
          parent_id TEXT,
          sort_order INTEGER,
          revision_hash TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          PRIMARY KEY (id, version_id)
        );

        CREATE INDEX IF NOT EXISTS idx_syllabus_items_version ON syllabus_items(version_id);
        CREATE INDEX IF NOT EXISTS idx_syllabus_items_parent ON syllabus_items(parent_id);
      `,
    },
  ];
}

function checksum(sql: string): string {
  return crypto.createHash('sha256').update(sql).digest('hex');
}

export async function ensureMigrationsTable(db: Database): Promise<void> {
  const mig = getMigrationList()[0];
  await db.exec(mig.sql);
  await db.run(
    'INSERT OR IGNORE INTO schema_migrations (id, checksum, applied_at) VALUES (?, ?, ?)',
    [mig.id, checksum(mig.sql), Date.now()]
  );
}

export async function applyMigrations(db: Database): Promise<MigrationResult> {
  await ensureMigrationsTable(db);

  const rows = await db.all('SELECT id FROM schema_migrations');
  const appliedSet = new Set(rows.map((r: any) => String(r.id)));

  const applied: string[] = [];
  const alreadyApplied: string[] = [];

  for (const mig of getMigrationList().slice(1)) {
    if (appliedSet.has(mig.id)) {
      alreadyApplied.push(mig.id);
      continue;
    }
    // sql.js wrapper doesn't support transactions currently; keep migrations additive.
    await db.exec(mig.sql);
    await db.run('INSERT INTO schema_migrations (id, checksum, applied_at) VALUES (?, ?, ?)', [
      mig.id,
      checksum(mig.sql),
      Date.now(),
    ]);
    applied.push(mig.id);
  }

  return { applied, alreadyApplied };
}

export function createDbBackup(sourcePath: string, backupDirectory: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const base = path.basename(sourcePath);
  const dest = path.join(backupDirectory, `${base}.${timestamp}.bak`);

  fs.mkdirSync(backupDirectory, { recursive: true });
  fs.copyFileSync(sourcePath, dest);
  return dest;
}

export function writeFileAtomically(targetPath: string, data: Buffer): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });

  const tmpName = `.${path.basename(targetPath)}.${process.pid}.${Date.now()}.tmp`;
  const tmpPath = path.join(dir, tmpName);

  fs.writeFileSync(tmpPath, data);
  try {
    if (!fs.existsSync(targetPath)) {
      fs.renameSync(tmpPath, targetPath);
      return;
    }

    // Fallback for Windows locks: write directly.
    // (Atomicity is best-effort in this environment.)
    fs.writeFileSync(targetPath, fs.readFileSync(tmpPath));
    fs.unlinkSync(tmpPath);
  } catch (err: any) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore
    }
    throw err;
  }
}


export function createDbBackupIfExists(sourcePath: string, backupDirectory: string): string | null {
  if (!fs.existsSync(sourcePath)) return null;
  return createDbBackup(sourcePath, backupDirectory);
}

export function verifyDbFileExists(dbPath: string): void {
  if (!fs.existsSync(dbPath)) {
    throw new Error(`Banco não encontrado em ${dbPath}`);
  }
}
