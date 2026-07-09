'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

interface MoveData {
  moveRow: number;
  moveCol: number;
  symbol: string;
  wasByAgent: boolean;
}

interface ReplayPageProps {
  params: Promise<{ id: string }>;
}

export default function ReplayPage({ params }: ReplayPageProps) {
  const { id } = use(params);

  const [moves, setMoves] = useState<MoveData[]>([]);
  const [currentStep, setCurrentStep] = useState(-1);
  const [agentName, setAgentName] = useState('');
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/games/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setMoves(data.moves ?? []);
        setAgentName(data.agent?.name ?? '');
        setResult(data.game?.result ?? '');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handlePlay = () => {
    if (currentStep < moves.length - 1) {
      setCurrentStep((s) => s + 1);
    }
  };

  const handlePause = () => setCurrentStep(-1);

  const handleAutoPlay = () => {
    let step = -1;
    const interval = setInterval(() => {
      step++;
      if (step >= moves.length) {
        clearInterval(interval);
        return;
      }
      setCurrentStep(step);
    }, 800);
  };

  // Build the board from moves up to currentStep
  const buildBoard = (): (string | null)[][] => {
    let board: (string | null)[][] = [
      [null, null, null],
      [null, null, null],
      [null, null, null],
    ];

    for (let i = 0; i <= currentStep && i < moves.length; i++) {
      const move = moves[i];
      board[move.moveRow][move.moveCol] = move.symbol as 'X' | 'O';
    }

    return board;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-2 border-zinc-400 dark:border-zinc-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  const board = buildBoard();
  const currentMove = currentStep >= 0 && currentStep < moves.length ? moves[currentStep] : null;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <nav className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold">← Volver</Link>
          <h1 className="text-lg font-semibold">Replay — vs {agentName}</h1>
        </nav>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center gap-6 px-6 py-8">
        {/* Result */}
        {result && (
          <span className={`text-xl font-bold ${
            result === 'player_win'
              ? 'text-green-600 dark:text-green-400'
              : result === 'agent_win'
                ? 'text-red-600 dark:text-red-400'
                : 'text-zinc-600 dark:text-zinc-400'
          }`}>
            {result === 'player_win' ? '¡Victoria!' : result === 'agent_win' ? 'Derrota' : 'Empate'}
          </span>
        )}

        {/* Board */}
        <div className="grid grid-cols-3 gap-2 w-64 h-64 sm:w-80 sm:h-80">
          {board.map((row, ri) =>
            row.map((cell, ci) => (
              <div
                key={`${ri}-${ci}`}
                className="flex items-center justify-center bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm"
              >
                <AnimatePresence>
                  {cell && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400 }}
                      className={`text-4xl font-bold ${
                        cell === 'X' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      {cell}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            )),
          )}
        </div>

        {/* Move info */}
        {currentMove && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Turno {currentStep + 1}: {currentMove.wasByAgent ? agentName : 'Tú'} colocó{' '}
            <span className={currentMove.symbol === 'X' ? 'text-green-600' : 'text-blue-600'}>
              {currentMove.symbol}
            </span>{' '}
            en ({currentMove.moveRow}, {currentMove.moveCol})
          </p>
        )}

        {/* Controls */}
        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={currentStep >= 0 ? handlePause : () => setCurrentStep(0)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg font-semibold text-sm"
          >
            {currentStep >= 0 ? 'Pausar' : 'Iniciar'}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePlay}
            disabled={currentStep >= moves.length - 1}
            className="px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-lg font-semibold text-sm disabled:opacity-50"
          >
            Siguiente
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleAutoPlay}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg font-semibold text-sm"
          >
            Auto-play
          </motion.button>
        </div>

        {/* Progress */}
        <div className="text-sm text-zinc-500">
          {currentStep + 1} / {moves.length} movimientos
        </div>
      </main>
    </div>
  );
}
