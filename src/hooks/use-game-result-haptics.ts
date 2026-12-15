import { useEffect, useRef } from 'react';
import { haptics, type GameResultFeedback } from '@/utils/haptics';

export function useGameResultHaptics(
  result: GameResultFeedback | null,
  eventKey: string | null
): void {
  const lastHandledEvent = useRef<string | null>(null);

  useEffect(() => {
    if (!result || !eventKey) return;

    const currentEvent = `${eventKey}:${result}`;
    if (lastHandledEvent.current === currentEvent) return;

    lastHandledEvent.current = currentEvent;
    void haptics.gameResult(result);
  }, [eventKey, result]);
}
