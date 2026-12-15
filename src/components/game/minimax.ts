import type { BoardCell, PlayerMark } from './tic-tac-toe-board';

const AI_MARK: PlayerMark = 'O';
const HUMAN_MARK: PlayerMark = 'X';

const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const MOVE_ORDER = [4, 0, 2, 6, 8, 1, 3, 5, 7];

export type AiDifficulty = 'easy' | 'medium' | 'hard';

export function getWinner(board: readonly BoardCell[]): PlayerMark | null {
  for (const [first, second, third] of WINNING_LINES) {
    const mark = board[first];
    if (mark && mark === board[second] && mark === board[third]) {
      return mark;
    }
  }

  return null;
}

function getRandomLegalMove(board: readonly BoardCell[]): number | null {
  const legalMoves = board.reduce<number[]>((moves, cell, index) => {
    if (cell === null) {
      moves.push(index);
    }

    return moves;
  }, []);

  if (legalMoves.length === 0) {
    return null;
  }

  return legalMoves[Math.floor(Math.random() * legalMoves.length)];
}

function getImmediateWinningMove(
  board: readonly BoardCell[],
  mark: PlayerMark
): number | null {
  for (const index of MOVE_ORDER) {
    if (board[index] !== null) {
      continue;
    }

    const nextBoard = [...board];
    nextBoard[index] = mark;
    if (getWinner(nextBoard) === mark) {
      return index;
    }
  }

  return null;
}

function minimax(
  board: BoardCell[],
  currentPlayer: PlayerMark,
  depth: number,
  alpha: number,
  beta: number
): number {
  const winner = getWinner(board);
  if (winner === AI_MARK) {
    return 10 - depth;
  }
  if (winner === HUMAN_MARK) {
    return depth - 10;
  }
  if (board.every((cell) => cell !== null)) {
    return 0;
  }

  if (currentPlayer === AI_MARK) {
    let bestScore = Number.NEGATIVE_INFINITY;

    for (const index of MOVE_ORDER) {
      if (board[index] !== null) {
        continue;
      }

      board[index] = AI_MARK;
      bestScore = Math.max(
        bestScore,
        minimax(board, HUMAN_MARK, depth + 1, alpha, beta)
      );
      board[index] = null;
      alpha = Math.max(alpha, bestScore);

      if (beta <= alpha) {
        break;
      }
    }

    return bestScore;
  }

  let bestScore = Number.POSITIVE_INFINITY;

  for (const index of MOVE_ORDER) {
    if (board[index] !== null) {
      continue;
    }

    board[index] = HUMAN_MARK;
    bestScore = Math.min(
      bestScore,
      minimax(board, AI_MARK, depth + 1, alpha, beta)
    );
    board[index] = null;
    beta = Math.min(beta, bestScore);

    if (beta <= alpha) {
      break;
    }
  }

  return bestScore;
}

export function getBestAiMove(board: readonly BoardCell[]): number | null {
  if (board.length !== 9) {
    throw new RangeError('A Tic-Tac-Toe board must contain 9 cells.');
  }

  if (getWinner(board) || board.every((cell) => cell !== null)) {
    return null;
  }

  const workingBoard = [...board];
  let bestMove: number | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const index of MOVE_ORDER) {
    if (workingBoard[index] !== null) {
      continue;
    }

    workingBoard[index] = AI_MARK;
    const score = minimax(
      workingBoard,
      HUMAN_MARK,
      1,
      Number.NEGATIVE_INFINITY,
      Number.POSITIVE_INFINITY
    );
    workingBoard[index] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = index;
    }
  }

  return bestMove;
}

export function getAiMove(
  board: readonly BoardCell[],
  difficulty: AiDifficulty
): number | null {
  if (board.length !== 9) {
    throw new RangeError('A Tic-Tac-Toe board must contain 9 cells.');
  }

  if (getWinner(board) || board.every((cell) => cell !== null)) {
    return null;
  }

  if (difficulty === 'easy') {
    return getRandomLegalMove(board);
  }

  if (difficulty === 'medium') {
    const winningMove = getImmediateWinningMove(board, AI_MARK);
    if (winningMove !== null) {
      return winningMove;
    }

    const blockingMove = getImmediateWinningMove(board, HUMAN_MARK);
    if (blockingMove !== null) {
      return blockingMove;
    }

    if (Math.random() < 0.35) {
      return getRandomLegalMove(board);
    }
  }

  return getBestAiMove(board);
}
