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
  // NOTE: for now these are embedded to avoid adding runtime file I/O complexity.
  // Later we can load from a migrations/ folder.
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
  fs.renameSync(tmpPath, targetPath);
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
