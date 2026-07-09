import { createClient } from 'better-sqlite3';
import path from 'path';

/**
 * Initialize the SQLite database by running the schema SQL directly.
 * This is a fallback for development — in production use drizzle-kit migrate.
 */
export function initDatabase(): void {
  const dbPath = path.join(process.cwd(), '.better-sqlite3.db');

  try {
    const sqlite = createClient(dbPath);
    const db = sqlite.exec;

    db(`
      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('basic', 'tool', 'expert')),
        model TEXT DEFAULT 'gemma4:e4b',
        prompt TEXT,
        config TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    db(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        playerSymbol TEXT DEFAULT 'X' NOT NULL CHECK(playerSymbol IN ('X', 'O')),
        agentId TEXT NOT NULL REFERENCES agents(id),
        result TEXT CHECK(result IN ('player_win', 'agent_win', 'draw')),
        startedAt TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
        endedAt TEXT
      );
    `);

    db(`
      CREATE TABLE IF NOT EXISTS moves (
        id TEXT PRIMARY KEY,
        gameId TEXT NOT NULL REFERENCES games(id),
        boardState TEXT NOT NULL,
        moveRow INTEGER NOT NULL,
        moveCol INTEGER NOT NULL,
        symbol TEXT NOT NULL CHECK(symbol IN ('X', 'O')),
        wasByAgent INTEGER DEFAULT 0,
        outcome TEXT,
        turnNumber INTEGER NOT NULL
      );
    `);

    db(`
      CREATE TABLE IF NOT EXISTS agent_scores (
        id TEXT PRIMARY KEY,
        agentId TEXT NOT NULL UNIQUE REFERENCES agents(id),
        wins INTEGER DEFAULT 0 NOT NULL,
        losses INTEGER DEFAULT 0 NOT NULL,
        draws INTEGER DEFAULT 0 NOT NULL
      );
    `);

    sqlite.close();
    console.log('Database initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize database:', err);
    throw err;
  }
}
