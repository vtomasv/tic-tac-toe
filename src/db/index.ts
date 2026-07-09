import Database from 'better-sqlite3';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), '.better-sqlite3.db');

let sqlite: Database.Database | null = null;
let dbInstance: BetterSQLite3Database | null = null;

function initDB(): BetterSQLite3Database {
  if (!dbInstance) {
    sqlite = new Database(dbPath);
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('foreign_keys = ON');
    dbInstance = drizzle(sqlite, { schema: undefined });

    // Ensure tables exist
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY, name TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('basic', 'tool', 'expert')),
        model TEXT DEFAULT 'gemma4:e4b', prompt TEXT, config TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY, playerSymbol TEXT DEFAULT 'X' NOT NULL CHECK(playerSymbol IN ('X', 'O')),
        agentId TEXT NOT NULL REFERENCES agents(id),
        result TEXT CHECK(result IN ('player_win', 'agent_win', 'draw')),
        startedAt TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, endedAt TEXT
      );
    `);

    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS moves (
        id TEXT PRIMARY KEY, gameId TEXT NOT NULL REFERENCES games(id),
        boardState TEXT NOT NULL, moveRow INTEGER NOT NULL, moveCol INTEGER NOT NULL,
        symbol TEXT NOT NULL CHECK(symbol IN ('X', 'O')), wasByAgent INTEGER DEFAULT 0,
        outcome TEXT, turnNumber INTEGER NOT NULL
      );
    `);

    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS agent_scores (
        id TEXT PRIMARY KEY, agentId TEXT NOT NULL UNIQUE REFERENCES agents(id),
        wins INTEGER DEFAULT 0 NOT NULL, losses INTEGER DEFAULT 0 NOT NULL, draws INTEGER DEFAULT 0 NOT NULL
      );
    `);
  }

  return dbInstance;
}

/** Default export — returns the Drizzle instance, initializing on first call */
export function db(): BetterSQLite3Database {
  return initDB();
}
