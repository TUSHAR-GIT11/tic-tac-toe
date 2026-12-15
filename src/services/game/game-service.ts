import type { BoardCell, PlayerMark } from '@/components/game/tic-tac-toe-board';
import type { AiDifficulty } from '@/components/game/minimax';
import { supabase } from '@/services/supabase/client';

export type AiGameState = {
  board: BoardCell[];
  currentPlayer: PlayerMark;
  status: 'playing' | 'completed';
  winner: PlayerMark | null;
  difficulty: AiDifficulty;
  gameId: string | null;
  coinsAwarded: number;
  awaitingSecondChance: boolean;
  secondChanceUsed: boolean;
};

export type AiSecondChanceResult =
  | {
      outcome: 'accepted' | 'finalized';
      state: AiGameState;
    }
  | {
      outcome: 'insufficient_coins';
      requiredCoins: number;
      balance: number;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBoardCell(value: unknown): value is BoardCell {
  return value === null || value === 'X' || value === 'O';
}

function parseAiGameState(value: unknown): AiGameState {
  if (!isRecord(value)) {
    throw new Error('The game service returned an invalid game state.');
  }

  const boardValue = value.board;
  if (
    !Array.isArray(boardValue) ||
    boardValue.length !== 9 ||
    !boardValue.every(isBoardCell)
  ) {
    throw new Error('The game service returned an invalid board.');
  }

  if (
    (value.currentPlayer !== 'X' && value.currentPlayer !== 'O') ||
    (value.status !== 'playing' && value.status !== 'completed') ||
    (value.winner !== null && value.winner !== 'X' && value.winner !== 'O') ||
    (value.difficulty !== 'easy' &&
      value.difficulty !== 'medium' &&
      value.difficulty !== 'hard') ||
    (value.gameId !== null && typeof value.gameId !== 'string') ||
    typeof value.coinsAwarded !== 'number' ||
    !Number.isInteger(value.coinsAwarded) ||
    value.coinsAwarded < 0 ||
    ('awaitingSecondChance' in value &&
      typeof value.awaitingSecondChance !== 'boolean') ||
    ('secondChanceUsed' in value && typeof value.secondChanceUsed !== 'boolean')
  ) {
    throw new Error('The game service returned invalid game details.');
  }

  return {
    board: boardValue,
    currentPlayer: value.currentPlayer,
    status: value.status,
    winner: value.winner,
    difficulty: value.difficulty,
    gameId: value.gameId,
    coinsAwarded: value.coinsAwarded,
    awaitingSecondChance: value.awaitingSecondChance === true,
    secondChanceUsed: value.secondChanceUsed === true,
  };
}

async function callAiGameRpc(
  name: 'start_ai_game' | 'make_ai_game_move',
  parameters: Record<string, unknown>
): Promise<AiGameState> {
  const { data, error } = await supabase.rpc(name, parameters);
  if (error) {
    const errorDetails = [error.message, error.details, error.hint].filter(
      (detail): detail is string => Boolean(detail)
    );
    const errorMessage = [
      errorDetails.join('\n'),
      error.code ? `Code: ${error.code}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    throw new Error(errorMessage || 'The AI game request failed.');
  }
  return parseAiGameState(data);
}

export function startAiGame(
  difficulty: AiDifficulty,
  requestId: string
): Promise<AiGameState> {
  return callAiGameRpc('start_ai_game', {
    p_difficulty: difficulty,
    p_request_id: requestId,
  });
}

export function makeAiGameMove(
  requestId: string,
  position: number
): Promise<AiGameState> {
  return callAiGameRpc('make_ai_game_move', {
    p_request_id: requestId,
    p_position: position,
  });
}

export async function resolveAiSecondChance(
  requestId: string,
  actionId: string,
  accept: boolean
): Promise<AiSecondChanceResult> {
  const { data, error } = await supabase.rpc('resolve_ai_second_chance', {
    p_request_id: requestId,
    p_action_id: actionId,
    p_accept: accept,
  });
  if (error) {
    const errorDetails = [error.message, error.details, error.hint].filter(
      (detail): detail is string => Boolean(detail)
    );
    const errorMessage = [
      errorDetails.join('\n'),
      error.code ? `Code: ${error.code}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    throw new Error(errorMessage || 'The Second Chance request failed.');
  }

  if (!isRecord(data) || typeof data.outcome !== 'string') {
    throw new Error('The Second Chance service returned an invalid response.');
  }

  if (data.outcome === 'insufficient_coins') {
    if (
      typeof data.requiredCoins !== 'number' ||
      typeof data.balance !== 'number' ||
      !Number.isInteger(data.requiredCoins) ||
      !Number.isInteger(data.balance)
    ) {
      throw new Error('The Second Chance service returned invalid wallet details.');
    }
    return {
      outcome: 'insufficient_coins',
      requiredCoins: data.requiredCoins,
      balance: data.balance,
    };
  }

  if (data.outcome !== 'accepted' && data.outcome !== 'finalized') {
    throw new Error('The Second Chance service returned an unknown outcome.');
  }
  return {
    outcome: data.outcome,
    state: parseAiGameState(data),
  };
}
