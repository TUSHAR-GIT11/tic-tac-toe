import { getCurrentUserHistory } from '@/services/api/auth-client';

export type MatchResult = 'win' | 'loss' | 'draw';

export type GameHistoryItem = {
  id: string;
  opponent: string;
  mode: string;
  gameMode: string;
  result: MatchResult;
  playedAt: string;
};

export function getGameHistory(): Promise<GameHistoryItem[]> {
  return getCurrentUserHistory();
}
