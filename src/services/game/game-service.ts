import type { BoardCell, PlayerMark } from '@/components/game/tic-tac-toe-board';
import { saveAiGameResult } from '@/services/api/auth-client';

export async function saveAiGame(
  board: BoardCell[],
  winner: PlayerMark | null
): Promise<{ id: string }> {
  return saveAiGameResult(board, winner);
}
