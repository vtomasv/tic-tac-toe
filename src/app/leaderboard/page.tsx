'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

interface LeaderboardEntry {
  agentId: string;
  name: string;
  type: string;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  totalGames: number;
}

const typeLabels: Record<string, string> = {
  basic: 'Básico',
  tool: 'Tool-using',
  expert: 'Experto',
};

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/leaderboard')
      .then((r) => r.json())
      .then((data) => setEntries(data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      <header className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <nav className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold">
            ← Volver
          </Link>
          <h1 className="text-lg font-semibold">🏆 Ranking</h1>
        </nav>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-8">
        <h2 className="text-2xl font-bold mb-6">Clasificación de Agentes</h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-zinc-400 dark:border-zinc-600 border-t-transparent rounded-full" />
          </div>
        ) : entries.length === 0 ? (
          <p className="text-zinc-500 text-center py-12">
            Aún no hay datos. ¡Juega algunas partidas!
          </p>
        ) : (
          <div className="space-y-3">
            {entries.map((entry, i) => (
              <motion.div
                key={entry.agentId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm"
              >
                {/* Rank */}
                <div
                  className={`w-10 h-10 flex items-center justify-center rounded-full font-bold ${
                    i === 0
                      ? 'bg-yellow-400 text-yellow-900'
                      : i === 1
                        ? 'bg-zinc-300 dark:bg-zinc-600 text-zinc-700 dark:text-zinc-200'
                        : i === 2
                          ? 'bg-orange-300 text-orange-900'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {i + 1}
                </div>

                {/* Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold">{entry.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      entry.type === 'basic'
                        ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                        : entry.type === 'tool'
                          ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                          : 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300'
                    }`}>
                      {typeLabels[entry.type] ?? entry.type}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-500">
                    V: {entry.wins} | D: {entry.losses} | E: {entry.draws} | Total: {entry.totalGames}
                  </p>
                </div>

                {/* Win rate bar */}
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-lg font-bold ${
                    entry.winRate >= 0.6
                      ? 'text-green-600 dark:text-green-400'
                      : entry.winRate >= 0.4
                        ? 'text-yellow-600 dark:text-yellow-400'
                        : 'text-red-600 dark:text-red-400'
                  }`}>
                    {(entry.winRate * 100).toFixed(0)}%
                  </span>
                  <div className="w-20 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${entry.winRate * 100}%` }}
                      transition={{ delay: i * 0.1 + 0.3, duration: 0.5 }}
                      className={`h-full rounded-full ${
                        entry.winRate >= 0.6
                          ? 'bg-green-500'
                          : entry.winRate >= 0.4
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                      }`}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <footer className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
        Construido con Next.js 16 + LangChain + Ollama
      </footer>
    </div>
  );
}
