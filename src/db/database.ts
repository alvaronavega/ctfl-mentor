import initSqlJs from 'sql.js';
import path from 'path';
import fs from 'fs';
import type { Database, DatabaseWriteResult } from './contracts';
import { applyMigrations, createDbBackupIfExists, writeFileAtomically } from './migrations';

let db: SqlJsWrapper | null = null;
let SQL: any = null;
let dbPath = '';
let databasePromise: Promise<SqlJsWrapper> | null = null;

class SqlJsWrapper implements Database {
  private database: any;

  constructor(database: any) {
    this.database = database;
  }

  async get(sql: string, params: any[] = []): Promise<any> {
    const stmt = this.database.prepare(sql);
    stmt.bind(params);
    let row: any = undefined;
    if (stmt.step()) {
      row = stmt.getAsObject();
    }
    stmt.free();
    return row;
  }

  async all(sql: string, params: any[] = []): Promise<any[]> {
    const stmt = this.database.prepare(sql);
    stmt.bind(params);
    const rows: any[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  async run(sql: string, params: any[] = []): Promise<DatabaseWriteResult> {
    const stmt = this.database.prepare(sql);
    stmt.bind(params);
    stmt.step();
    stmt.free();
    
    const changes = this.database.getRowsModified();
    const lastIDRes = this.database.exec("SELECT last_insert_rowid()");
    const lastID = lastIDRes[0]?.values[0]?.[0] || 0;
    
    saveDbToFile(this.database);
    return { changes, lastID };
  }

  async exec(sql: string): Promise<void> {
    this.database.exec(sql);
    saveDbToFile(this.database);
  }
}

let hasBackedUpDbFile = false;

function saveDbToFile(database: any) {
  if (!dbPath) return;
  try {
    const isTest = process.env.APP_ENV === 'test';

    if (!hasBackedUpDbFile && fs.existsSync(dbPath)) {
      // Avoid backups in tests to reduce file locking on Windows.
      if (!isTest) {
        createDbBackupIfExists(dbPath, path.join(process.cwd(), 'backups'));
      }
      hasBackedUpDbFile = true;
    }

    const data = database.export();
    const buffer = Buffer.from(data);
    writeFileAtomically(dbPath, buffer);
  } catch (err) {
    console.error("Failed to save sqlite file:", err);
  }
}

export function getDatabase(): Promise<Database> {
  if (!databasePromise) {
    databasePromise = initializeDatabase().catch((error) => {
      db = null;
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

async function initializeDatabase(): Promise<SqlJsWrapper> {
  if (!SQL) {
    SQL = await initSqlJs();
  }

  const isTest = process.env.APP_ENV === 'test';
  const testDbPath = path.join(process.cwd(), '.tmp', 'mentor_ctfl.test.db');
  const configuredTestDbPath = typeof process.env.TEST_DB_PATH === 'string' ? process.env.TEST_DB_PATH.trim() : '';

  dbPath = isTest
    ? (configuredTestDbPath || testDbPath)
    : path.join(process.cwd(), 'mentor_ctfl.db');

  hasBackedUpDbFile = false;
  let rawDb: any;

  if (isTest) {
    // Ensure test db directory exists
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    } catch {
      // ignore
    }

    const reset = String(process.env.RESET_TEST_DB || '').trim();
    if (reset === '1' || reset.toLowerCase() === 'true') {
      try {
        if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
      } catch {
        // ignore
      }
    }
  }

  if (dbPath && fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    rawDb = new SQL.Database(fileBuffer);
  } else {
    rawDb = new SQL.Database();
  }

  db = new SqlJsWrapper(rawDb);

  // Initialize tables
  await db.exec(`
    CREATE TABLE IF NOT EXISTS progress (
      id TEXT PRIMARY KEY,
      data TEXT,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS flashcards (
      id TEXT PRIMARY KEY,
      data TEXT,
      created_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS interactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lesson_title TEXT,
      question TEXT,
      answer TEXT,
      timestamp INTEGER
    );

    CREATE TABLE IF NOT EXISTS knowledge_base (
      id TEXT PRIMARY KEY,
      title TEXT,
      content TEXT,
      source TEXT,
      category TEXT,
      created_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS lesson_cache (
      topic_key TEXT PRIMARY KEY,
      lesson_json TEXT,
      tutor_scripts_json TEXT,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS study_notes (
      id TEXT PRIMARY KEY,
      lesson_topic TEXT,
      section_subtitle TEXT,
      title TEXT,
      content TEXT,
      kind TEXT DEFAULT 'note',
      created_at INTEGER,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS study_reminders (
      id TEXT PRIMARY KEY,
      title TEXT,
      lesson_topic TEXT,
      due_date TEXT,
      done INTEGER DEFAULT 0,
      created_at INTEGER,
      updated_at INTEGER
    );
  `);

  await applyMigrations(db);
  return db;
}
