import type { BoardCell } from '@/components/game/tic-tac-toe-board';
import type {
  AiGameReviewAccess,
  AiGameReviewMove,
} from '@/services/wallet/wallet-service';
import { getWinner } from '@/components/game/minimax';

export type AiGameReview = {
  headline: string;
  summary: string;
  keyMoments: string[];
  moves: AiGameReviewMove[];
};

function findImmediateWinningPositions(
  board: readonly BoardCell[],
  mark: 'X' | 'O'
): number[] {
  return board.reduce<number[]>((positions, cell, index) => {
    if (cell !== null) {
      return positions;
    }

    const nextBoard = [...board];
    nextBoard[index] = mark;
    if (getWinner(nextBoard) === mark) {
      positions.push(index);
    }
    return positions;
  }, []);
}

function describeCell(position: number): string {
  return `row ${Math.floor(position / 3) + 1}, column ${(position % 3) + 1}`;
}

export function generateAiGameReview(
  access: Extract<AiGameReviewAccess, { available: true; unlocked: true }>
): AiGameReview {
  const board: BoardCell[] = Array.from({ length: 9 }, () => null);
  const keyMoments: string[] = [];

  access.moves.forEach((move, index) => {
    if (move.mark === 'X') {
      const winningPositions = findImmediateWinningPositions(board, 'X');
      if (
        winningPositions.length > 0 &&
        !winningPositions.includes(move.position) &&
        keyMoments.length < 3
      ) {
        keyMoments.push(
          `Move ${index + 1}: You had an immediate win at ${describeCell(winningPositions[0])}.`
        );
      }
    }

    board[move.position] = move.mark;
    if (move.mark === 'X' && getWinner(board) === 'X' && keyMoments.length < 3) {
      keyMoments.push(`Move ${index + 1}: You completed your winning line.`);
    }
  });

  if (keyMoments.length === 0) {
    if (access.result === 'draw') {
      keyMoments.push('Both sides protected their lines and the game ended level.');
    } else if (access.result === 'loss') {
      keyMoments.push('Look for the opponent’s next winning square before each move.');
    } else {
      keyMoments.push('You found the winning line without leaving a forced reply.');
    }
  }

  const headline =
    access.result === 'win'
      ? 'A well-earned win'
      : access.result === 'draw'
        ? 'A balanced game'
        : 'A chance to improve';
  const resultDescription =
    access.result === 'win'
      ? 'You made the winning line.'
      : access.result === 'draw'
        ? 'Neither side completed a winning line.'
        : 'The AI completed the winning line.';

  return {
    headline,
    summary: `${resultDescription} This ${access.difficulty} game had ${access.moves.length} moves.`,
    keyMoments,
    moves: access.moves,
  };
}
