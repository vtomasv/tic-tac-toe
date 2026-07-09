import { spawn } from 'child_process';
import path from 'path';

export interface MinimaxResult {
  row: number;
  col: number;
  score: number;
}

export function callMinimax(
  board: (string | null)[][],
  agentSymbol: 'X' | 'O' = 'O',
): Promise<MinimaxResult> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(
      process.cwd(),
      'scripts',
      'minimax.py',
    );

    const pyProc = spawn('python3', [scriptPath], {
      timeout: 10_000, // 10s max — minimax is fast
    });

    let stdout = '';
    let stderr = '';

    pyProc.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    pyProc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    const boardString = board.map((row) =>
      row.map((cell) => cell ?? null),
    );

    pyProc.stdin.write(
      JSON.stringify({ board: boardString, agentSymbol }),
    );
    pyProc.stdin.end();

    pyProc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`minimax exited with code ${code}: ${stderr}`));
        return;
      }

      try {
        const result = JSON.parse(stdout.trim()) as MinimaxResult;
        resolve(result);
      } catch {
        reject(
          new Error(
            `Failed to parse minimax output: ${stdout}\n${stderr}`,
          ),
        );
      }
    });

    pyProc.on('error', (err) => {
      reject(err);
    });
  });
}
