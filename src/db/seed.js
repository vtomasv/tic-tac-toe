// Seed script — plain JS to work with any runtime
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(process.cwd(), '.better-sqlite3.db');

const DEFAULT_AGENTS = [
  {
    id: 'agent_basic',
    name: 'Básico',
    type: 'basic',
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
    type: 'tool',
    model: 'gemma4:e4b',
    prompt: `Eres un jugador estratégico de Tic-Tac-Toe. Usa la herramienta minimax para encontrar el mejor movimiento en cada turno.`,
  },
  {
    id: 'agent_expert',
    name: 'Experto',
    type: 'expert',
    model: 'gemma4:e4b',
    prompt: `Eres un campeón de Tic-Tac-Toe con memoria histórica. Consulta tu historial de partidas anteriores, usa minimax cuando sea necesario, y toma la mejor decisión posible para ganar o empatar.

Tu respuesta debe ser ÚNICAMENTE JSON: {"row": <0-2>, "col": <0-2>}`,
  },
];

function seed() {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  console.log('Seeding database...');

  const insertAgent = db.prepare(
    `INSERT OR IGNORE INTO agents (id, name, type, model, prompt) VALUES (?, ?, ?, ?, ?)`,
  );
  const insertScore = db.prepare(
    `INSERT OR IGNORE INTO agent_scores (id, agentId) VALUES (?, ?)`,
  );

  for (const agent of DEFAULT_AGENTS) {
    try {
      insertAgent.run(agent.id, agent.name, agent.type, agent.model, agent.prompt);
      insertScore.run(`score_${agent.id}`, agent.id);
      console.log(`  ✓ Created agent: ${agent.name} (${agent.type})`);
    } catch (err) {
      console.log(`  → Agent ${agent.name} already exists or error: ${err.message}`);
    }
  }

  db.close();
  console.log('Seed completed!');
}

try {
  seed();
} catch (err) {
  console.error('Seed failed:', err);
  process.exit(1);
}
