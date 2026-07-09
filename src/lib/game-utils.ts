export type Board = (string | null)[][];

export function createEmptyBoard(): Board {
  return [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ];
}

/** Check if a cell is valid for placement */
export function isValidMove(
  board: Board,
  row: number,
  col: number,
): boolean {
  return (
    row >= 0 &&
    row < 3 &&
    col >= 0 &&
    col < 3 &&
    board[row][col] === null
  );
}

/** Place a symbol on the board */
export function placeMove(
  board: Board,
  row: number,
  col: number,
  symbol: 'X' | 'O',
): Board {
  const newBoard = board.map((r) => [...r]);
  newBoard[row][col] = symbol;
  return newBoard;
}

/** Win conditions — all possible lines of 3 */
const WIN_LINES = [
  // Rows
  [[0, 0], [0, 1], [0, 2]],
  [[1, 0], [1, 1], [1, 2]],
  [[2, 0], [2, 1], [2, 2]],
  // Columns
  [[0, 0], [1, 0], [2, 0]],
  [[0, 1], [1, 1], [2, 1]],
  [[0, 2], [1, 2], [2, 2]],
  // Diagonals
  [[0, 0], [1, 1], [2, 2]],
  [[0, 2], [1, 1], [2, 0]],
];

/** Check for a winner. Returns symbol and winning line or null */
export interface WinnerResult {
  winner: 'X' | 'O';
  line: [number, number][];
}

export function checkWinner(
  board: Board,
): WinnerResult | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line as [[number, number], [number, number], [number, number]];
    const vA = board[a[0]][a[1]];
    if (vA && vA === board[b[0]][b[1]] && vA === board[c[0]][c[1]]) {
      return { winner: vA as 'X' | 'O', line };
    }
  }
  return null;
}

/** Check if the board is full (draw condition) */
export function isBoardFull(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell !== null));
}

/** Serialize board to a string key for DB storage */
export function serializeBoard(board: Board): string {
  return board.map((row) => row.map((c) => c ?? '-').join('')).join('');
}
