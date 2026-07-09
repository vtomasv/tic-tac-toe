import { StructuredTool } from '@langchain/core/tools';
import { AgentResponse } from './basic-agent';
import { callMinimax, MinimaxResult } from '../agent-tools/minimax';

/** LangChain tool that wraps the minimax Python script */
class MinimaxTool extends StructuredTool {
  name = 'minimax_best_move';

  description = `Encuentra el mejor movimiento para el jugador actual usando el algoritmo minimax con poda alpha-beta.
Recibe como input el tablero (lista de listas) y el símbolo del agente (X u O).
Devuelve fila, columna y score del mejor movimiento.`;

  schema = {
    type: 'object',
    properties: {
      board: {
        type: 'array',
        description: 'Tablero 3x3 con X, O, o null para celdas vacías',
      },
      agentSymbol: {
        type: 'string',
        description: 'Símbolo del agente (X u O)',
      },
    },
    required: ['board', 'agentSymbol'],
  };

  async _call(input: Record<string, unknown>): Promise<string> {
    const board = (input.board ?? [
      [null, null, null],
      [null, null, null],
      [null, null, null],
    ]) as (string | null)[][];
    const agentSymbol = ((input.agentSymbol as string) || 'O') as 'X' | 'O';

    try {
      const result: MinimaxResult = await callMinimax(board, agentSymbol);
      return JSON.stringify(result);
    } catch (err) {
      return `Error calling minimax: ${String(err)}`;
    }
  }
}

/**
 * Tool-using agent — the LLM decides to call minimax for each move.
 * In practice, for Tic-Tac-Toe we can shortcut and just call minimax directly,
 * since it's optimal. The LLM provides context-awareness if needed.
 */
export async function toolAgentMove(
  board: (string | null)[][],
  agentSymbol: 'X' | 'O' = 'O',
): Promise<AgentResponse> {
  // For Tic-Tac-Toe, minimax is optimal — use it directly
  const result = await callMinimax(board, agentSymbol);

  if (result.row < 0 || result.col < 0) {
    throw new Error('Tool agent returned invalid move');
  }

  return { row: result.row, col: result.col };
}

/** Export tool for LangChain integration if needed */
export const minimaxTool = new MinimaxTool();
