#!/usr/bin/env python3
"""
Minimax with alpha-beta pruning for Tic-Tac-Toe.

Reads board state from stdin as JSON: { "board": [[...]], "agentSymbol": "O" }
Outputs best move as JSON: { "row": int, "col": int, "score": float }
"""

import json
import sys
from typing import List, Tuple, Optional


def find_best_move(board: List[List[Optional[str]]], agent_symbol: str) -> dict:
    """Find the best move using minimax with alpha-beta pruning."""
    human_symbol = 'X' if agent_symbol == 'O' else 'O'

    best_score = float('-inf')
    best_move: Optional[Tuple[int, int]] = None

    for row in range(3):
        for col in range(3):
            if board[row][col] is None:
                board[row][col] = agent_symbol
                score = minimax(
                    board, 0, False, float('-inf'), float('inf'),
                    agent_symbol, human_symbol
                )
                board[row][col] = None
                if score > best_score:
                    best_score = score
                    best_move = (row, col)

    if best_move is None:
        return {"row": -1, "col": -1, "score": 0}

    return {
        "row": best_move[0],
        "col": best_move[1],
        "score": float(best_score),
    }


def minimax(
    board: List[List[Optional[str]]],
    depth: int,
    is_maximizing: bool,
    alpha: float,
    beta: float,
    agent_symbol: str,
    human_symbol: str,
) -> float:
    """Minimax algorithm with alpha-beta pruning."""
    # Check terminal states
    winner = check_winner(board)

    if winner == agent_symbol:
        return 10 - depth
    if winner == human_symbol:
        return depth - 10
    if is_full(board):
        return 0

    if is_maximizing:
        max_eval = float('-inf')
        for row in range(3):
            for col in range(3):
                if board[row][col] is None:
                    board[row][col] = agent_symbol
                    eval_ = minimax(
                        board, depth + 1, False, alpha, beta,
                        agent_symbol, human_symbol
                    )
                    board[row][col] = None
                    max_eval = max(max_eval, eval_)
                    alpha = max(alpha, eval_)
                    if beta <= alpha:
                        break
            if beta <= alpha:
                break
        return max_eval
    else:
        min_eval = float('inf')
        for row in range(3):
            for col in range(3):
                if board[row][col] is None:
                    board[row][col] = human_symbol
                    eval_ = minimax(
                        board, depth + 1, True, alpha, beta,
                        agent_symbol, human_symbol
                    )
                    board[row][col] = None
                    min_eval = min(min_eval, eval_)
                    beta = min(beta, eval_)
                    if beta <= alpha:
                        break
            if beta <= alpha:
                break
        return min_eval


def check_winner(board: List[List[Optional[str]]]) -> Optional[str]:
    """Check for a winner. Returns 'X', 'O', or None."""
    # Check rows
    for row in range(3):
        if board[row][0] and board[row][0] == board[row][1] == board[row][2]:
            return board[row][0]

    # Check columns
    for col in range(3):
        if board[0][col] and board[0][col] == board[1][col] == board[2][col]:
            return board[0][col]

    # Check diagonals
    if board[0][0] and board[0][0] == board[1][1] == board[2][2]:
        return board[0][0]

    if board[0][2] and board[0][2] == board[1][1] == board[2][0]:
        return board[0][2]

    return None


def is_full(board: List[List[Optional[str]]]) -> bool:
    """Check if the board is full."""
    for row in range(3):
        for col in range(3):
            if board[row][col] is None:
                return False
    return True


def main():
    """Main entry point. Reads from stdin, writes to stdout."""
    try:
        input_data = json.loads(sys.stdin.read())
        board = input_data.get('board', [[' ']*3]*3)

        # Normalize empty cells to None
        normalized = [
            [cell if cell == 'X' or cell == 'O' else None for cell in row]
            for row in board
        ]

        agent_symbol = input_data.get('agentSymbol', 'O')

        result = find_best_move(normalized, agent_symbol)
        print(json.dumps(result))
    except Exception as e:
        sys.stderr.write(f"Error: {e}\n")
        sys.exit(1)


if __name__ == '__main__':
    main()
