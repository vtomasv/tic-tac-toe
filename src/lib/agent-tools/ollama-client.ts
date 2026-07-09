import { ChatOllama } from '@langchain/ollama';

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const DEFAULT_MODEL = process.env.AGENT_MODEL || 'gemma4:e4b';

const modelCache = new Map<string, ChatOllama>();

function getModel(modelName: string): ChatOllama {
  const cacheKey = `${OLLAMA_URL}:${modelName}`;
  const cached = modelCache.get(cacheKey);
  if (cached) return cached;

  const model = new ChatOllama({
    baseUrl: OLLAMA_URL,
    model: modelName,
    temperature: 0.1, // Low for consistent game moves
    maxRetries: 2,
  });
  modelCache.set(cacheKey, model);
  return model;
}

interface AgentConfig {
  id: string;
  name: string;
  type: 'basic' | 'tool' | 'expert';
  model: string;
  prompt: string;
}

/**
 * Chat with the Ollama model, returning a plain text response.
 */
export async function chatWithModel(
  agent: AgentConfig,
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
): Promise<string> {
  const model = getModel(agent.model || DEFAULT_MODEL);

  const lcMessages = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const response = await model.invoke(lcMessages);
  return response.content as string;
}

/**
 * Board to text representation for the LLM.
 */
export function boardToString(board: (string | null)[][]) {
  return board.map((row) => row.map((c) => c ?? '-').join('')).join('\n');
}
