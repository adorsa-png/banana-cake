import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config/index.js';

let dbInstance = null;

export function getDb() {
  if (dbInstance) return dbInstance;

  const dbPath = config.dbPath;

  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');

  dbInstance = db;
  return db;
}

export function closeDb() {
  if (!dbInstance) return;
  dbInstance.close();
  dbInstance = null;
}
