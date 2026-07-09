'use server';

import { db } from '@/db';
import { agents, games, moves, agentScores } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  createEmptyBoard,
  isValidMove,
  placeMove,
  checkWinner,
  isBoardFull,
} from '@/lib/game-utils';
import { makeAgentMove, saveGameOutcome } from '@/lib/agents';

export interface GameResult {
  board: (string | null)[][];
  winner: 'X' | 'O' | null;
  winLine: [number, number][] | null;
  isDraw: boolean;
  isOver: boolean;
}

/** Create a new game against an agent */
export async function createGame(
  agentId: string,
): Promise<{ gameId: string; board: (string | null)[][]; playerSymbol: 'X' | 'O' }> {
  const gameId = `game_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const instance = db();
  await instance.insert(games).values({
    id: gameId,
    agentId,
    playerSymbol: 'X',
  });

  return {
    gameId,
    board: createEmptyBoard(),
    playerSymbol: 'X',
  };
}

/** Make a move — player moves then agent responds */
export async function playerMoveAction(
  gameId: string,
  row: number,
  col: number,
): Promise<GameResult> {
  const instance = db();

  // Get game from DB
  const [game] = await instance.select().from(games).where(eq(games.id, gameId)).limit(1);

  if (!game || game.result) {
    return {
      board: createEmptyBoard(),
      winner: null,
      winLine: null,
      isDraw: false,
      isOver: true,
    };
  }

  // Get current moves for this game to reconstruct the board
  const existingMoves = await instance
    .select()
    .from(moves)
    .where(eq(moves.gameId, gameId))
    .orderBy(moves.turnNumber);

  let board = createEmptyBoard();
  let turn = existingMoves.length;

  for (const move of existingMoves) {
    board = placeMove(board, move.moveRow!, move.moveCol!, move.symbol as 'X' | 'O');
    turn++;
  }

  // Validate player's move
  if (!isValidMove(board, row, col)) {
    return { board, winner: null, winLine: null, isDraw: false, isOver: false };
  }

  // Place player's move
  board = placeMove(board, row, col, game.playerSymbol as 'X' | 'O');

  await instance.insert(moves).values({
    id: `move_${gameId}_${turn}`,
    gameId,
    boardState: JSON.stringify(board),
    moveRow: row,
    moveCol: col,
    symbol: game.playerSymbol as 'X' | 'O',
    wasByAgent: false,
    turnNumber: turn,
  });

  turn++;

  // Check if player won
  const playerWin = checkWinner(board);
  if (playerWin) {
    await endGame(gameId, 'player_win');
    return { board, winner: playerWin.winner, winLine: playerWin.line, isDraw: false, isOver: true };
  }

  // Check for draw before agent moves
  if (isBoardFull(board)) {
    await endGame(gameId, 'draw');
    return { board, winner: null, winLine: null, isDraw: true, isOver: true };
  }

  // Agent's turn
  const agentSymbol = game.playerSymbol === 'X' ? 'O' : 'X';

  try {
    const agentMove = await makeAgentMove(
      game.agentId,
      board,
      game.playerSymbol as 'X' | 'O',
    );

    if (agentMove.row >= 0 && agentMove.col >= 0) {
      board = placeMove(board, agentMove.row, agentMove.col, agentSymbol);

      await instance.insert(moves).values({
        id: `move_${gameId}_${turn}`,
        gameId,
        boardState: JSON.stringify(board),
        moveRow: agentMove.row,
        moveCol: agentMove.col,
        symbol: agentSymbol,
        wasByAgent: true,
        turnNumber: turn,
      });

      const agentWin = checkWinner(board);
      if (agentWin) {
        await endGame(gameId, 'agent_win');
        return { board, winner: agentWin.winner, winLine: agentWin.line, isDraw: false, isOver: true };
      }

      if (isBoardFull(board)) {
        await endGame(gameId, 'draw');
        return { board, winner: null, winLine: null, isDraw: true, isOver: true };
      }
    }
  } catch (err) {
    console.error('Agent move failed:', err);
  }

  return { board, winner: null, winLine: null, isDraw: false, isOver: false };
}

/** End a game and update scores */
async function endGame(
  gameId: string,
  result: 'player_win' | 'agent_win' | 'draw',
): Promise<void> {
  const instance = db();

  await instance.update(games).set({ result, endedAt: new Date().toISOString() }).where(eq(games.id, gameId));

  const [game] = await instance.select().from(games).where(eq(games.id, gameId)).limit(1);

  if (game) {
    const [score] = await instance.select().from(agentScores).where(eq(agentScores.agentId, game.agentId)).limit(1);

    if (score) {
      await instance.update(agentScores)
        .set({
          wins: score.wins + (result === 'agent_win' ? 1 : 0),
          losses: score.losses + (result === 'player_win' ? 1 : 0),
          draws: score.draws + (result === 'draw' ? 1 : 0),
        })
        .where(eq(agentScores.agentId, game.agentId));
    }

    await saveGameOutcome(gameId, result);
  }
}

/** Update agent configuration */
export async function updateAgentConfig(
  agentId: string,
  config: { name?: string; prompt?: string; model?: string },
): Promise<boolean> {
  const instance = db();

  const [agent] = await instance.select().from(agents).where(eq(agents.id, agentId)).limit(1);
  if (!agent) return false;

  await instance.update(agents).set({
    ...(config.name !== undefined && { name: config.name }),
    ...(config.prompt !== undefined && { prompt: config.prompt }),
    ...(config.model !== undefined && { model: config.model }),
  }).where(eq(agents.id, agentId));

  return true;
}
