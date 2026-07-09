'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

// Pre-programmed animation sequence for landing — X and O take turns
const ANIMATION_MOVES = [
  [0, 0], // X
  [1, 1], // O
  [2, 0], // X
  [0, 2], // O
  [2, 2], // X
  [1, 0], // O
  [2, 1], // X (wins!)
];

export default function LandingPage() {
  const [board, setBoard] = useState<string[][]>([
    ['', '', ''],
    ['', '', ''],
    ['', '', ''],
  ]);
  const [moveIndex, setMoveIndex] = useState(0);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (moveIndex >= ANIMATION_MOVES.length) return;

    const timer = setTimeout(() => {
      const [row, col] = ANIMATION_MOVES[moveIndex];
      const symbol = moveIndex % 2 === 0 ? 'X' : 'O';

      setBoard((prev) => {
        const next = prev.map((r) => [...r]);
        next[row][col] = symbol;
        return next;
      });

      setMoveIndex((i) => i + 1);
    }, 600);

    return () => clearTimeout(timer);
  }, [moveIndex]);

  if (!hasEntered) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-8 p-4">
        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-4xl sm:text-5xl font-bold tracking-tight text-center"
        >
          Tic-Tac-Toe con Agentes de IA
        </motion.h1>

        {/* Animated board */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="grid grid-cols-3 gap-2 w-56 h-56 sm:w-72 sm:h-72"
        >
          {board.map((row, ri) =>
            row.map((cell, ci) => (
              <motion.div
                key={`${ri}-${ci}`}
                className="flex items-center justify-center bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-700 text-3xl sm:text-4xl font-bold"
                animate={
                  cell
                    ? { scale: [1, 1.2, 1], color: cell === 'X' ? '#ef4444' : '#3b82f6' }
                    : {}
                }
              >
                <AnimatePresence>
                  {cell && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                    >
                      {cell}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            )),
          )}
        </motion.div>

        {/* Enter button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: moveIndex >= ANIMATION_MOVES.length ? 1 : 3 }}
        >
          <Link href="/dashboard">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-8 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-full font-semibold text-lg shadow-lg hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors"
              onClick={() => setHasEntered(true)}
            >
              ¡Jugar!
            </motion.button>
          </Link>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
          className="text-zinc-500 dark:text-zinc-400 text-sm max-w-xs text-center"
        >
          Enfrenta tu mente contra tres tipos de agentes: Básico, Tool-using y Experto.
          ¿Podrás ganarles a todos?
        </motion.p>
      </div>
    );
  }

  return null; // Will be navigated away before rendering
}
