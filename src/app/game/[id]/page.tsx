'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { playerMoveAction } from '@/app/actions';

interface GamePageProps {
  params: Promise<{ id: string }>;
}

export default function GamePage({ params }: GamePageProps) {
  const { id } = use(params);
  const router = useRouter();

  const [board, setBoard] = useState<(string | null)[][]>([
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ]);
  const [winner, setWinner] = useState<string | null>(null);
  const [winLine, setWinLine] = useState<[number, number][] | null>(null);
  const [isDraw, setIsDraw] = useState(false);
  const [isOver, setIsOver] = useState(false);
  const [isAgentThinking, setIsAgentThinking] = useState(false);
  const [agentName, setAgentName] = useState('');

  // Load game data on mount
  useEffect(() => {
    const loadGame = async () => {
      try {
        const res = await fetch(`/api/games/${id}`);
        if (!res.ok) {
          // New game or not found — start empty
          return;
        }

        const data = await res.json();

        if (data.agent?.name) {
          setAgentName(data.agent.name);
        }

        if (data.game?.result) {
          // Game already ended
          setIsOver(true);

          if (data.game.result === 'player_win') {
            setWinner('X');
          } else if (data.game.result === 'agent_win') {
            setWinner('O');
          } else if (data.game.result === 'draw') {
            setIsDraw(true);
          }

          // Reconstruct board from moves
          const currentBoard: (string | null)[][] = [
            [null, null, null],
            [null, null, null],
            [null, null, null],
          ];

          for (const move of data.moves) {
            currentBoard[move.moveRow][move.moveCol] = move.symbol;
          }

          setBoard(currentBoard);
        } else {
          // Active game — reconstruct board state
          const currentBoard: (string | null)[][] = [
            [null, null, null],
            [null, null, null],
            [null, null, null],
          ];

          for (const move of data.moves) {
            currentBoard[move.moveRow][move.moveCol] = move.symbol;
          }

          setBoard(currentBoard);
        }
      } catch (err) {
        console.error('Failed to load game:', err);
      }
    };

    loadGame();
  }, [id]);

  const handleCellClick = async (row: number, col: number) => {
    if (isOver || isAgentThinking || board[row][col] !== null) return;

    setIsAgentThinking(true);

    try {
      // Call server action — this places the player's move AND the agent's response
      const result = await playerMoveAction(id, row, col);

      setBoard(result.board);

      if (result.winner && result.winLine) {
        setWinner(result.winner);
        setWinLine(result.winLine);
        setIsOver(true);
      }

      if (result.isDraw) {
        setIsDraw(true);
        setIsOver(true);
      }

      if (result.isOver) {
        setIsOver(true);
      }
    } catch (err) {
      console.error('Move failed:', err);
    } finally {
      setIsAgentThinking(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <nav className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold">
            ← Volver
          </Link>
          <span className="text-sm text-zinc-500">
            {agentName ? `vs ${agentName}` : 'Partida en curso'}
          </span>
        </nav>
      </header>

      {/* Game area */}
      <main className="flex-1 flex flex-col items-center justify-center gap-8 px-6 py-8">
        {/* Status message */}
        <div className="text-center min-h-[3rem]">
          {isOver ? (
            <motion.h2
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`text-3xl font-bold ${
                isDraw
                  ? 'text-zinc-600 dark:text-zinc-400'
                  : winner === 'X'
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
              }`}
            >
              {isDraw
                ? '¡Empate!'
                : winner === 'X'
                  ? '¡Ganaste! 🎉'
                  : '¡El agente ganó!'}
            </motion.h2>
          ) : isAgentThinking ? (
            <div className="flex items-center gap-3 justify-center">
              <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" />
              <p className="text-blue-600 dark:text-blue-400 font-semibold">
                El agente está pensando...
              </p>
            </div>
          ) : (
            <p className="text-zinc-600 dark:text-zinc-400">Tu turno — coloca tu X</p>
          )}
        </div>

        {/* Board */}
        <div className="grid grid-cols-3 gap-2 w-72 h-72 sm:w-80 sm:h-80">
          {board.map((row, ri) =>
            row.map((cell, ci) => {
              const isWinCell = winLine?.some(
                ([r, c]) => r === ri && c === ci,
              );

              return (
                <motion.button
                  key={`${ri}-${ci}`}
                  whileHover={
                    !cell && !isOver ? { scale: 1.05 } : {}
                  }
                  whileTap={
                    !cell && !isOver ? { scale: 0.95 } : {}
                  }
                  disabled={
                    !!cell || isOver || isAgentThinking
                  }
                  onClick={() => handleCellClick(ri, ci)}
                  className={`flex items-center justify-center rounded-xl text-4xl font-bold transition-colors border shadow-sm ${
                    isWinCell
                      ? 'bg-green-100 dark:bg-green-900 border-green-400'
                      : isOver && cell
                        ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                        : 'bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-750 border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  <AnimatePresence>
                    {cell && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                        }}
                        className={
                          cell === 'X'
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-blue-600 dark:text-blue-400'
                        }
                      >
                        {cell}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            }),
          )}
        </div>

        {/* End game actions */}
        {isOver && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-4"
          >
            <Link href="/dashboard">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-lg font-semibold"
              >
                Volver al inicio
              </motion.button>
            </Link>

            <Link href={`/replays/${id}`}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg font-semibold"
              >
                Ver Replay
              </motion.button>
            </Link>
          </motion.div>
        )}
      </main>
    </div>
  );
}
