import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

let db: any = null;

export async function getDatabase() {
  if (db) return db;
  
  const dbPath = path.join(process.cwd(), 'mentor_ctfl.db');
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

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
      category TEXT, -- 'syllabus', 'test', 'custom'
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

  return db;
}
