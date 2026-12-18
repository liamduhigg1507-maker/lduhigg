import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";

/**
 * SQLite database (better-sqlite3). One file holds the catalogue, availability
 * checks and all user data. Set DATABASE_PATH to move it; the default is
 * ./data/reelhouse.db. Swap this module for Postgres when you need several
 * app servers.
 */

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS titles (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  year INTEGER,
  popularity REAL NOT NULL DEFAULT 0,
  added_at TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE VIRTUAL TABLE IF NOT EXISTS titles_fts USING fts5(
  id UNINDEXED, name, people, genres, synopsis,
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TABLE IF NOT EXISTS availability (
  source_id TEXT PRIMARY KEY,
  title_id TEXT NOT NULL,
  ok INTEGER NOT NULL,
  status INTEGER,
  detail TEXT,
  checked_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar INTEGER NOT NULL DEFAULT 0,
  kids INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  prefs TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS profiles_user ON profiles(user_id);

CREATE TABLE IF NOT EXISTS watchlist (
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title_id TEXT NOT NULL,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (profile_id, title_id)
);

CREATE TABLE IF NOT EXISTS ratings (
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title_id TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (rating IN ('up', 'down', 'love')),
  rated_at INTEGER NOT NULL,
  PRIMARY KEY (profile_id, title_id)
);

CREATE TABLE IF NOT EXISTS progress (
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title_id TEXT NOT NULL,
  episode INTEGER,
  position REAL NOT NULL,
  duration REAL NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (profile_id, title_id)
);

CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title_id TEXT NOT NULL,
  episode INTEGER,
  started_at INTEGER NOT NULL,
  watched_at INTEGER NOT NULL,
  finished INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS history_profile ON history(profile_id, watched_at DESC);
CREATE INDEX IF NOT EXISTS history_title ON history(title_id, watched_at DESC);
`;

const globalForDb = globalThis as unknown as { __reelhouseDb?: Database.Database };

export function databasePath(): string {
  return process.env.DATABASE_PATH ?? path.join(/* turbopackIgnore: true */ process.cwd(), "data", "reelhouse.db");
}

/** The shared connection, created on first use. Survives hot reloads in dev. */
export function db(): Database.Database {
  if (globalForDb.__reelhouseDb) return globalForDb.__reelhouseDb;
  const file = databasePath();
  mkdirSync(path.dirname(file), { recursive: true });
  const conn = new Database(file);
  // Build workers and the dev server may open the file at the same time.
  conn.pragma("busy_timeout = 5000");
  conn.exec(SCHEMA);
  globalForDb.__reelhouseDb = conn;
  return conn;
}

export function getMeta(key: string): string | undefined {
  const row = db().prepare("SELECT value FROM meta WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value;
}

export function setMeta(key: string, value: string): void {
  db().prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}
