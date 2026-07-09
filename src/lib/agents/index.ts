import { db } from '@/db';
import { agents as agentsTable } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { AgentResponse } from './basic-agent';
import { basicAgentMove } from './basic-agent';
import { toolAgentMove } from './tool-agent';
import { expertAgentMove, saveGameOutcome } from './expert-agent';

/**
 * Make a move using the agent identified by agentId.
 */
export async function makeAgentMove(
  agentId: string,
  board: (string | null)[][],
  playerSymbol: 'X' | 'O',
): Promise<AgentResponse> {
  const instance = db();

  const [agent] = await instance.select().from(agentsTable).where(eq(agentsTable.id, agentId)).limit(1);

  if (!agent) {
    throw new Error(`Agent ${agentId} not found`);
  }

  const agentSymbol = playerSymbol === 'X' ? 'O' : 'X';

  switch (agent.type) {
    case 'basic':
      return basicAgentMove(board, agent.model ?? 'gemma4:e4b', agent.prompt || undefined);

    case 'tool':
      return toolAgentMove(board, agentSymbol);

    case 'expert':
      return expertAgentMove(board, agent.model ?? 'gemma4:e4b', agent.prompt || undefined);

    default:
      throw new Error(`Unknown agent type: ${agent.type}`);
  }
}

export { saveGameOutcome };
