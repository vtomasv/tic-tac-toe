import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  integer,
  real,
} from 'drizzle-orm/sqlite-core';

export const agents = sqliteTable('agents', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  type: text('type', { enum: ['basic', 'tool', 'expert'] }).notNull(),
  model: text('model').default('gemma4:e4b'),
  prompt: text('prompt'),
  config: text('config', { mode: 'json' }).$type<Record<string, unknown>>(),
  createdAt: text('createdAt')
    .default(sql`CURRENT_TIMESTAMP`),
});

export const games = sqliteTable('games', {
  id: text('id').primaryKey().notNull(),
  playerSymbol: text('playerSymbol', { enum: ['X', 'O'] })
    .default('X')
    .notNull(),
  agentId: text('agentId')
    .notNull()
    .references(() => agents.id),
  result: text('result', {
    enum: ['player_win', 'agent_win', 'draw'],
  }),
  startedAt: text('startedAt').default(sql`CURRENT_TIMESTAMP`).notNull(),
  endedAt: text('endedAt'),
});

export const moves = sqliteTable('moves', {
  id: text('id').primaryKey().notNull(),
  gameId: text('gameId')
    .notNull()
    .references(() => games.id),
  boardState: text('boardState').notNull(),
  moveRow: integer('moveRow').notNull(),
  moveCol: integer('moveCol').notNull(),
  symbol: text('symbol', { enum: ['X', 'O'] }).notNull(),
  wasByAgent: integer('wasByAgent', { mode: 'boolean' }).default(false),
  outcome: text('outcome'),
  turnNumber: integer('turnNumber').notNull(),
});

export const agentScores = sqliteTable('agent_scores', {
  id: text('id').primaryKey().notNull(),
  agentId: text('agentId')
    .notNull()
    .unique()
    .references(() => agents.id),
  wins: integer('wins').default(0).notNull(),
  losses: integer('losses').default(0).notNull(),
  draws: integer('draws').default(0).notNull(),
});

// Tipos derivados para TypeScript
export type Agent = typeof agents.$inferSelect;
export type Game = typeof games.$inferSelect;
export type Move = typeof moves.$inferSelect;
export type AgentScore = typeof agentScores.$inferSelect;
