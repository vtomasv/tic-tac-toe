'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { createGame } from '@/app/actions';

interface AgentInfo {
  id: string;
  name: string;
  type: 'basic' | 'tool' | 'expert';
  model?: string;
  score?: { wins: number; losses: number; draws: number };
}

const typeLabels: Record<string, string> = {
  basic: 'Básico',
  tool: 'Tool-using',
  expert: 'Experto',
};

const typeDescriptions: Record<string, string> = {
  basic: 'Solo usa su inteligencia del modelo. Responde movimientos en JSON.',
  tool: 'Usa el algoritmo minimax como herramienta para encontrar los mejores movimientos.',
  expert: 'Combina memoria histórica con herramientas y razonamiento avanzado.',
};

export default function Dashboard() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/agents')
      .then((r) => r.json())
      .then((data) => setAgents(data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <nav className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold">Tic-Tac-Toe IA</h1>
          <div className="flex gap-4">
            <Link href="/dashboard" className="font-semibold text-zinc-900 dark:text-zinc-100 hover:underline">
              Inicio
            </Link>
            <Link href="/leaderboard" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
              Ranking
            </Link>
            <Link href="/agents" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
              Agentes
            </Link>
          </div>
        </nav>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-8">
        {/* Hero section */}
        <section className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold mb-2"
          >
            Elige tu contrincante
          </motion.h2>
          <p className="text-zinc-600 dark:text-zinc-400">
            Selecciona un agente y demuestra tus habilidades en el Tic-Tac-Toe.
          </p>
        </section>

        {/* Agent cards */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-zinc-400 dark:border-zinc-600 border-t-transparent rounded-full" />
          </div>
        ) : (
          <div className="grid sm:grid-cols-3 gap-6 mb-12">
            {agents.map((agent, i) => (
              <motion.div
                key={agent.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ scale: 1.03 }}
                className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-lg">{agent.name}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    agent.type === 'basic'
                      ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                      : agent.type === 'tool'
                        ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                        : 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300'
                  }`}>
                    {typeLabels[agent.type] ?? agent.type}
                  </span>
                </div>

                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                  {typeDescriptions[agent.type]}
                </p>

                {/* Score summary */}
                {agent.score && (
                  <div className="flex gap-3 text-xs text-zinc-500 dark:text-zinc-500 mb-4">
                    <span className="text-green-600 dark:text-green-400">V: {agent.score.wins}</span>
                    <span className="text-red-600 dark:text-red-400">D: {agent.score.losses}</span>
                    <span className="text-zinc-500">E: {agent.score.draws}</span>
                  </div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={async () => {
                    try {
                      const result = await createGame(agent.id);
                      router.push(`/game/${result.gameId}`);
                    } catch (err) {
                      console.error('Failed to start game:', err);
                    }
                  }}
                  className="w-full py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-lg font-semibold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors"
                >
                  Jugar
                </motion.button>
              </motion.div>
            ))}
          </div>
        )}

        {/* Quick links */}
        <section className="grid sm:grid-cols-2 gap-4">
          <Link href="/leaderboard" className="group">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm"
            >
              <h3 className="font-bold text-lg mb-1 group-hover:text-blue-600 transition-colors">🏆 Ranking</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Consulta qué agentes tienen mejor tasa de victorias.
              </p>
            </motion.div>
          </Link>

          <Link href="/agents" className="group">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm"
            >
              <h3 className="font-bold text-lg mb-1 group-hover:text-blue-600 transition-colors">⚙️ Gestionar Agentes</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Crea, modifica o elimina agentes de juego.
              </p>
            </motion.div>
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
        Construido con Next.js 16 + LangChain + Ollama
      </footer>
    </div>
  );
}

/** Start a new game against an agent */
async function startGame(agentId: string) {
  try {
    const res = await fetch('/api/agents', { method: 'GET' });
    // For now, just navigate to the game page — actual game creation happens on the game page
    window.location.href = `/game/new?agent=${agentId}`;
  } catch (err) {
    console.error('Failed to start game:', err);
  }
}
