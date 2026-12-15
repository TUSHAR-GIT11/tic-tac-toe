import { useEffect, useState } from 'react';
import type { PlayerMark } from '@/components/game/tic-tac-toe-board';

const WIN_LINE_DISPLAY_DURATION_MS = 2000;

export function useWinAnimationDelay(
  winner: PlayerMark | null,
  matchKey: string
): boolean {
  const [completedMatchKey, setCompletedMatchKey] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!winner) {
      return;
    }

    const timeout = setTimeout(() => {
      setCompletedMatchKey(matchKey);
    }, WIN_LINE_DISPLAY_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [matchKey, winner]);

  return winner !== null && completedMatchKey === matchKey;
}
