# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

- **Next.js 16.2.10** — App Router only. This version has breaking changes vs older Next.js; read guides in `node_modules/next/dist/docs/` before assuming APIs match training data (see AGENTS.md).
- **React 19.2.4** with JSX runtime (`"jsx": "react-jsx"`).
- **TypeScript 5** — strict mode enabled, path alias `@/*` maps to `src/*`.
- **Tailwind CSS v4** via `@tailwindcss/postcss` (PostCSS config in `postcss.config.mjs`).
- **React Compiler** (`babel-plugin-react-compiler` 1.0.0) installed as a dev dependency — enables automatic memoization.
- **SQLite** via better-sqlite3, with **Drizzle ORM** for schema and queries.
- **LangChain.js** + **ChatOllama** for agent orchestration (default model: `gemma4:e4b` via Ollama at `localhost:11434`; override with `AGENT_MODEL` env var).
- **framer-motion** for UI animations.

## Commands

```bash
npm run dev          # Start dev server on http://localhost:3000
npm run build        # Production build
npm start            # Serve production build
npm run lint         # Run ESLint (eslint-config-next 16.2.10)
npm run db:generate  # Generate Drizzle migrations from schema
npm run db:migrate   # Apply Drizzle migrations to SQLite DB
npm run db:seed      # Seed default agents into the DB
```

Ollama must be running with `gemma4:e4b` model before starting the dev server.

## Architecture

### Routes (App Router)

| Route                  | Description                     |
| ---------------------- | ------------------------------- |
| `/`                    | Landing page with animated intro  |
| `/dashboard`           | Main screen — choose opponent     |
| `/game/[id]`           | Active game board                 |
| `/leaderboard`         | Agent win-rate ranking            |
| `/agents`              | Agent CRUD management             |
| `/replays/[id]`        | Animated replay of a past game    |

### API Routes (Route Handlers)

| Method | Route                  | Description                     |
| ------ | ---------------------- | ------------------------------- |
| GET    | `/api/agents`          | List all agents with scores       |
| POST   | `/api/agents`          | Create a new agent                |
| GET    | `/api/agents/:id`      | Get agent detail                  |
| PUT    | `/api/agents/:id`      | Update agent config               |
| DELETE | `/api/agents/:id`      | Delete an agent                   |
| GET    | `/api/games`           | List all games                    |
| GET    | `/api/games/:id`       | Get game detail + moves + agent   |
| GET    | `/api/leaderboard`     | Agent rankings by win rate        |

### Server Actions

Defined in `src/app/actions.ts` (`'use server'` directive):
- `createGame(agentId)` — creates a game row, returns `{ gameId, board, playerSymbol }`
- `playerMoveAction(gameId, row, col)` — places player move, triggers agent response, returns updated game state
- `updateAgentConfig(agentId, config)` — updates an agent's name/model/prompt

### Database Schema (Drizzle + SQLite)

Tables in `src/db/schema.ts`:
- **agents** — id, name, type (`basic`/`tool`/`expert`), model, prompt, config (JSON)
- **games** — id, playerSymbol, agentId (FK), result, startedAt, endedAt
- **moves** — id, gameId (FK), boardState, moveRow, moveCol, symbol, wasByAgent, outcome, turnNumber
- **agent_scores** — id, agentId (unique FK), wins, losses, draws

### Agent Orchestration

Three agent types in `src/lib/agents/`:
1. **Basic** (`basic-agent.ts`) — LLM-only, prompt with board state, responds JSON `{row, col}`
2. **Tool-using** (`tool-agent.ts`) — calls Python minimax script via `callMinimax()` wrapper
3. **Expert** (`expert-agent.ts`) — combines LLM + minimax tool + historical move lookup from SQLite

Unified entry point: `makeAgentMove(agentId, board, playerSymbol)` in `src/lib/agents/index.ts`.

### Game Utilities

`src/lib/game-utils.ts`:
- `createEmptyBoard()` — returns 3×3 null matrix
- `isValidMove(board, row, col)` — validates a cell placement
- `placeMove(board, row, col, symbol)` — places X/O on board, returns new board
- `checkWinner(board)` — returns `{ winner, line }` or null
- `isBoardFull(board)` — check for draw condition
- `serializeBoard(board)` — converts to string key for DB

### Python Minimax

Script at `scripts/minimax.py`: receives board JSON via stdin, outputs best move as JSON on stdout.
Node.js wrapper at `src/lib/agent-tools/minimax.ts` uses `child_process.spawn()`.
