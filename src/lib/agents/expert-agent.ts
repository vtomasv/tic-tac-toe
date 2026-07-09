import { db } from '@/db';
import { moves as movesTable, games as gamesTable } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { AgentResponse } from './basic-agent';
import { callMinimax } from '../agent-tools/minimax';
import { chatWithModel, boardToString } from '../agent-tools/ollama-client';

const EXPERT_SYSTEM_PROMPT = `Eres un experto jugador de Tic-Tac-Toe con memoria histórica.
Puedes analizar patrones del tablero y recordar partidas anteriores para mejorar tu estrategia.

Recibirás:
1. El estado actual del tablero.
2. Estadísticas históricas de movimientos similares (si existen).
3. La sugerencia de minimax (óptimo en teoría, pero puedes ajustarlo según experiencia).

Tu respuesta debe ser ÚNICAMENTE JSON: {"row": <0-2>, "col": <0-2>}`;

/** Query historical moves for similar board states */
async function recallBestMoves(boardState: string): Promise<string | null> {
  const instance = await db();

  const history = await instance
    .select({
      row: movesTable.moveRow,
      col: movesTable.moveCol,
      outcome: movesTable.outcome,
    })
    .from(movesTable)
    .where(
      and(
        eq(movesTable.boardState, boardState),
        eq(movesTable.wasByAgent, true),
      ),
    )
    .limit(10);

  if (history.length === 0) return null;

  const winCount: Record<string, number> = {};
  const drawCount: Record<string, number> = {};

  for (const m of history) {
    const key = `${m.row},${m.col}`;
    switch (m.outcome) {
      case 'agent_win':
        winCount[key] = (winCount[key] ?? 0) + 1;
        break;
      case 'draw':
        drawCount[key] = (drawCount[key] ?? 0) + 1;
        break;
    }
  }

  return JSON.stringify({ history, winCount, drawCount });
}

/** Expert agent — combines LLM reasoning + minimax tool + historical memory */
export async function expertAgentMove(
  board: (string | null)[][],
  model: string,
  customPrompt?: string,
): Promise<AgentResponse> {
  const boardState = boardToString(board);

  // Get minimax suggestion
  let minimaxSuggestion = '';
  try {
    const mmResult = await callMinimax(board);
    if (mmResult.row >= 0 && mmResult.col >= 0) {
      minimaxSuggestion = `Sugerencia de minimax: fila ${mmResult.row}, columna ${mmResult.col}`;
    }
  } catch {
    // ignore minimax failures
  }

  // Recall historical data
  const boardKey = boardState.replace(/-/g, '_');
  let historyInfo = 'No hay datos históricos para este estado del tablero.';
  try {
    const recall = await recallBestMoves(boardKey);
    if (recall) {
      historyInfo = `Datos históricos:\n${recall}`;
    }
  } catch {
    // ignore history failures
  }

  const system = customPrompt ?? EXPERT_SYSTEM_PROMPT;
  const userMessage = `Tablero actual:
${boardState}

${minimaxSuggestion ? minimaxSuggestion : 'No se pudo obtener sugerencia de minimax.'}

${historyInfo}

¿Cuál es tu mejor movimiento?`;

  let response = await chatWithModel(
    { id: 'expert', name: 'Experto', type: 'expert', model },
    [
      { role: 'system', content: system },
      { role: 'user', content: userMessage },
    ],
  );

  // Clean up response — extract JSON
  response = response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

  try {
    const parsed = JSON.parse(response) as AgentResponse;
    if (typeof parsed.row === 'number' && typeof parsed.col === 'number' &&
        parsed.row >= 0 && parsed.row < 3 && parsed.col >= 0 && parsed.col < 3) {
      return parsed;
    }
  } catch {
    // fall through
  }

  const jsonMatch = response.match(/\{[^}]+\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as AgentResponse;
      if (typeof parsed.row === 'number' && typeof parsed.col === 'number') return parsed;
    } catch {
      // fall through
    }
  }

  throw new Error(`Expert agent failed to produce a valid move. Response: ${response}`);
}

/** Save game outcome for learning */
export async function saveGameOutcome(
  gameId: string,
  outcome: 'agent_win' | 'player_win' | 'draw',
): Promise<void> {
  const instance = await db();
  await instance.update(movesTable).set({ outcome }).where(eq(movesTable.gameId, gameId));
}
