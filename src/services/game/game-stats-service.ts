import { getCurrentUserStats } from '@/services/api/auth-client';

export type GameStats = {
  games: number;
  wins: number;
  losses: number;
  draws: number;
};

export function getCurrentUserGameStats(): Promise<GameStats> {
  return getCurrentUserStats();
}
