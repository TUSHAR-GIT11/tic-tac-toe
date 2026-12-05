export type PlayerMark = 'X' | 'O';
export type BoardCell = PlayerMark | null;

export const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export function createEmptyBoard(): BoardCell[] {
  return Array<BoardCell>(9).fill(null);
}

export function getWinner(board: BoardCell[]): PlayerMark | null {
  for (const [first, second, third] of WINNING_LINES) {
    const mark = board[first];
    if (mark && mark === board[second] && mark === board[third]) {
      return mark;
    }
  }

  return null;
}

export function getOutcome(board: BoardCell[]) {
  const winner = getWinner(board);
  if (winner) {
    return { status: 'won' as const, winner, endReason: 'line' as const };
  }
  if (board.every((cell) => cell !== null)) {
    return { status: 'draw' as const, winner: null, endReason: 'draw' as const };
  }
  return { status: 'playing' as const, winner: null, endReason: null };
}
