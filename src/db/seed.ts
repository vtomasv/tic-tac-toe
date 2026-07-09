import { db } from './index';
import { agents, agentScores } from './schema';
import { eq } from 'drizzle-orm';

const DEFAULT_AGENTS = [
  {
    id: 'agent_basic',
    name: 'Básico',
    type: 'basic' as const,
    model: 'gemma4:e4b',
    prompt: `Eres un jugador de Tic-Tac-Toe. Juegas en un tablero 3x3 con filas (0-2) y columnas (0-2).

Reglas:
- Cada celda puede estar vacía, contener "X" o "O".
- Tu objetivo es conseguir tres fichas iguales en fila, columna o diagonal.
- Nunca respondas movimientos que estén ocupados.

FORMATO DE RESPUESTA: Responde ÚNICAMENTE un JSON: {"row": <0-2>, "col": <0-2>}
No añadas explicaciones ni texto adicional.`,
  },
  {
    id: 'agent_tool',
    name: 'Tool-using',
    type: 'tool' as const,
    model: 'gemma4:e4b',
    prompt: `Eres un jugador estratégico de Tic-Tac-Toe. Usa la herramienta minimax para encontrar el mejor movimiento en cada turno.`,
  },
  {
    id: 'agent_expert',
    name: 'Experto',
    type: 'expert' as const,
    model: 'gemma4:e4b',
    prompt: `Eres un campeón de Tic-Tac-Toe con memoria histórica. Consulta tu historial de partidas anteriores, usa minimax cuando sea necesario, y toma la mejor decisión posible para ganar o empatar.

Tu respuesta debe ser ÚNICAMENTE JSON: {"row": <0-2>, "col": <0-2>}`,
  },
];

async function seed() {
  console.log('Seeding database...');

  for (const agent of DEFAULT_AGENTS) {
    // Check if agent already exists
    const [existing] = await db
      .select({ id: agents.id })
      .from(agents)
      .where(eq(agents.id, agent.id))
      .limit(1);

    if (existing) {
      console.log(`  → Agent ${agent.name} already exists, skipping.`);
      continue;
    }

    await db.insert(agents).values(agent);
    await db.insert(agentScores).values({
      id: `score_${agent.id}`,
      agentId: agent.id,
    });
    console.log(`  ✓ Created agent: ${agent.name} (${agent.type})`);
  }

  console.log('Seed completed!');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(() => process.exit(0));
