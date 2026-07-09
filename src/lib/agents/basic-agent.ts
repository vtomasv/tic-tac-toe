import { chatWithModel, boardToString } from '../agent-tools/ollama-client';

const BASIC_SYSTEM_PROMPT = `Eres un jugador de Tic-Tac-Toe. Juegas en un tablero 3x3 con filas (0-2) y columnas (0-2).

Reglas:
- Cada celda puede estar vacía, contener "X" o "O".
- Tu objetivo es conseguir tres fichas iguales en fila, columna o diagonal.
- Nunca respondas movimientos que estén ocupados.

FORMATO DE RESPUESTA: Responde ÚNICAMENTE un JSON: {"row": <0-2>, "col": <0-2>}
No añadas explicaciones ni texto adicional.`;

export interface AgentResponse {
  row: number;
  col: number;
}

/**
 * Basic agent that relies solely on the LLM prompt — no tools.
 */
export async function basicAgentMove(
  board: (string | null)[][],
  model: string,
  customPrompt?: string,
): Promise<AgentResponse> {
  const system = customPrompt ?? BASIC_SYSTEM_PROMPT;
  const boardText = boardToString(board);

  const messages = [
    { role: 'system' as const, content: system },
    {
      role: 'user' as const,
      content: `Tablero actual:\n${boardText}\n\nTu turno. ¿Qué movimiento haces?`,
    },
  ];

  let response = await chatWithModel(
    { id: 'basic', name: 'Básico', type: 'basic', model },
    messages,
  );

  // Clean up the response — extract JSON from possible markdown fences
  response = response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

  try {
    const parsed = JSON.parse(response) as AgentResponse;
    if (
      typeof parsed.row === 'number' &&
      typeof parsed.col === 'number' &&
      parsed.row >= 0 &&
      parsed.row < 3 &&
      parsed.col >= 0 &&
      parsed.col < 3
    ) {
      return parsed;
    }
  } catch {
    // fall through
  }

  // Fallback: try to parse any JSON object in the text
  const jsonMatch = response.match(/\{[^}]+\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as AgentResponse;
      if (typeof parsed.row === 'number' && typeof parsed.col === 'number') {
        return parsed;
      }
    } catch {
      // fall through
    }
  }

  throw new Error(
    `Basic agent failed to produce a valid move. Response: ${response}`,
  );
}
