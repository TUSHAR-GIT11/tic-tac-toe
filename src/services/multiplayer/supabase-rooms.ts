import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  BoardCell,
  PlayerMark,
} from '@/components/game/tic-tac-toe-board';
import { supabase } from '@/services/supabase/client';

export type OnlinePlayer = {
  userId: string;
  name: string;
  connected: boolean;
};

export type OnlineGame = {
  roomId: string;
  roomCode: string;
  board: BoardCell[];
  currentPlayer: PlayerMark;
  players: Record<PlayerMark, OnlinePlayer | null>;
  status:
    | 'waiting'
    | 'playing'
    | 'paused'
    | 'won'
    | 'draw'
    | 'abandoned';
  winner: PlayerMark | null;
  endReason: 'line' | 'draw' | 'disconnect' | null;
  round: number;
  myMark: PlayerMark;
};

export type StoredRoomCredentials = {
  roomCode: string;
};

export type MultiplayerRoomChannelHandlers = {
  onRoomState: (message: unknown) => void;
  onPresenceChange: () => void;
  onChannelCreated: (channel: RealtimeChannel) => void;
  onSubscribeStatus: (status: string, error?: Error) => void;
  isCurrent: () => boolean;
};

type JsonRecord = Record<string, unknown>;

let roomChannelLifecycleQueue: Promise<void> = Promise.resolve();

function runRoomChannelLifecycle<T>(operation: () => Promise<T>): Promise<T> {
  const result = roomChannelLifecycleQueue.then(operation, operation);
  roomChannelLifecycleQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

async function removeChannel(channel: RealtimeChannel): Promise<void> {
  const status = await supabase.removeChannel(channel);
  if (status !== 'ok') {
    throw new Error(`Could not remove the previous Realtime channel (${status}).`);
  }
}

const GAME_STATUSES = [
  'waiting',
  'playing',
  'paused',
  'won',
  'draw',
  'abandoned',
] as const;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPlayerMark(value: unknown): value is PlayerMark {
  return value === 'X' || value === 'O';
}

function parsePlayer(value: unknown): OnlinePlayer | null {
  if (value === null) {
    return null;
  }
  if (
    !isRecord(value) ||
    typeof value.userId !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.connected !== 'boolean'
  ) {
    throw new Error('The multiplayer service returned invalid player data.');
  }
  return {
    userId: value.userId,
    name: value.name,
    connected: value.connected,
  };
}

function parseOnlineGame(value: unknown): OnlineGame {
  if (
    !isRecord(value) ||
    typeof value.roomId !== 'string' ||
    typeof value.roomCode !== 'string' ||
    !Array.isArray(value.board) ||
    value.board.length !== 9 ||
    !value.board.every((cell) => cell === null || isPlayerMark(cell)) ||
    !isPlayerMark(value.currentPlayer) ||
    !isRecord(value.players) ||
    !GAME_STATUSES.includes(
      value.status as (typeof GAME_STATUSES)[number]
    ) ||
    (value.winner !== null && !isPlayerMark(value.winner)) ||
    (value.endReason !== null &&
      value.endReason !== 'line' &&
      value.endReason !== 'draw' &&
      value.endReason !== 'disconnect') ||
    typeof value.round !== 'number' ||
    !Number.isInteger(value.round) ||
    !isPlayerMark(value.myMark)
  ) {
    throw new Error('The multiplayer service returned an invalid room state.');
  }

  return {
    roomId: value.roomId,
    roomCode: value.roomCode,
    board: value.board as BoardCell[],
    currentPlayer: value.currentPlayer,
    players: {
      X: parsePlayer(value.players.X),
      O: parsePlayer(value.players.O),
    },
    status: value.status as OnlineGame['status'],
    winner: value.winner,
    endReason: value.endReason,
    round: value.round,
    myMark: value.myMark,
  };
}

function parseBroadcastRoom(
  value: unknown,
  myMark: PlayerMark,
  previousGame: OnlineGame
): OnlineGame {
  let roomValue = value;
  if (isRecord(roomValue) && 'payload' in roomValue) {
    roomValue = roomValue.payload;
  }
  if (
    isRecord(roomValue) &&
    isRecord(roomValue.room)
  ) {
    roomValue = roomValue.room;
  }
  if (!isRecord(roomValue)) {
    throw new Error('The multiplayer service sent an invalid room update.');
  }

  const xPlayer = parseDatabasePlayer(
    roomValue.x_user_id,
    roomValue.x_name,
    previousGame.players.X
  );
  const oPlayer = parseDatabasePlayer(
    roomValue.o_user_id,
    roomValue.o_name,
    previousGame.players.O
  );

  return parseOnlineGame({
    roomId: roomValue.id,
    roomCode: roomValue.room_code,
    board: roomValue.board,
    currentPlayer: roomValue.current_player,
    players: { X: xPlayer, O: oPlayer },
    status: roomValue.status,
    winner: roomValue.winner,
    endReason: roomValue.end_reason,
    round: roomValue.round,
    myMark,
  });
}

function parseDatabasePlayer(
  userId: unknown,
  name: unknown,
  previous: OnlinePlayer | null
): OnlinePlayer | null {
  if (userId === null) {
    return null;
  }
  if (typeof userId !== 'string' || typeof name !== 'string') {
    throw new Error('The multiplayer service sent invalid player data.');
  }
  return {
    userId,
    name,
    connected: previous?.userId === userId && previous.connected,
  };
}

async function callRoomRpc(
  functionName:
    | 'create_multiplayer_room'
    | 'join_multiplayer_room'
    | 'rejoin_multiplayer_room'
    | 'make_multiplayer_move'
    | 'reset_multiplayer_room'
    | 'claim_multiplayer_disconnect_win',
  parameters: Record<string, unknown>
): Promise<OnlineGame> {
  const { data, error } = await supabase.rpc(functionName, parameters);
  if (error) {
    throw new Error(error.message);
  }
  return parseOnlineGame(data);
}

export function subscribeMultiplayerRoomChannel(
  roomId: string,
  userId: string,
  handlers: MultiplayerRoomChannelHandlers
): Promise<RealtimeChannel | null> {
  return runRoomChannelLifecycle(async () => {
    const topic = `realtime:xo-room:${roomId}`;
    const staleChannels = supabase
      .getChannels()
      .filter((channel) => channel.topic === topic);
    await Promise.all(staleChannels.map(removeChannel));

    if (!handlers.isCurrent()) {
      return null;
    }

    const channel = supabase.channel(`xo-room:${roomId}`, {
      config: {
        private: true,
        presence: { key: userId },
      },
    });

    channel.on('broadcast', { event: 'room_state' }, handlers.onRoomState);
    channel.on('presence', { event: 'sync' }, handlers.onPresenceChange);
    channel.on('presence', { event: 'join' }, handlers.onPresenceChange);
    channel.on('presence', { event: 'leave' }, handlers.onPresenceChange);

    handlers.onChannelCreated(channel);
    if (!handlers.isCurrent()) {
      await removeChannel(channel);
      return null;
    }

    channel.subscribe(handlers.onSubscribeStatus);
    return channel;
  });
}

export function removeMultiplayerRoomChannel(
  channel: RealtimeChannel
): Promise<void> {
  return runRoomChannelLifecycle(() => removeChannel(channel));
}

export function createRoom(name: string): Promise<OnlineGame> {
  return callRoomRpc('create_multiplayer_room', { p_name: name });
}

export function joinRoom(roomCode: string, name: string): Promise<OnlineGame> {
  return callRoomRpc('join_multiplayer_room', {
    p_room_code: roomCode,
    p_name: name,
  });
}

export function rejoinRoom(roomCode: string): Promise<OnlineGame> {
  return callRoomRpc('rejoin_multiplayer_room', { p_room_code: roomCode });
}

export function makeMove(roomCode: string, index: number): Promise<OnlineGame> {
  return callRoomRpc('make_multiplayer_move', {
    p_room_code: roomCode,
    p_index: index,
  });
}

export function resetRoom(roomCode: string): Promise<OnlineGame> {
  return callRoomRpc('reset_multiplayer_room', { p_room_code: roomCode });
}

export function leaveRoom(roomCode: string): Promise<void> {
  return callVoidRpc('leave_multiplayer_room', { p_room_code: roomCode });
}

export async function touchRoom(roomCode: string): Promise<void> {
  return callVoidRpc('touch_multiplayer_room', { p_room_code: roomCode });
}

export async function claimDisconnectWin(
  roomCode: string
): Promise<OnlineGame | null> {
  try {
    return await callRoomRpc('claim_multiplayer_disconnect_win', {
      p_room_code: roomCode,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('may still reconnect')
    ) {
      return null;
    }
    throw error;
  }
}

async function callVoidRpc(
  functionName: 'leave_multiplayer_room' | 'touch_multiplayer_room',
  parameters: Record<string, unknown>
): Promise<void> {
  const { error } = await supabase.rpc(functionName, parameters);
  if (error) {
    throw new Error(error.message);
  }
}

export function gameFromBroadcast(
  value: unknown,
  myMark: PlayerMark,
  previousGame: OnlineGame
): OnlineGame {
  return parseBroadcastRoom(value, myMark, previousGame);
}

export function readPresentUserIds(channel: RealtimeChannel): Set<string> {
  const state = channel.presenceState<{
    presence_ref: string;
    userId?: unknown;
  }>();
  const userIds = new Set<string>();

  for (const metas of Object.values(state)) {
    for (const meta of metas) {
      if (
        isRecord(meta) &&
        typeof meta.userId === 'string'
      ) {
        userIds.add(meta.userId);
      }
    }
  }

  return userIds;
}

export function applyPresence(
  game: OnlineGame,
  presentUserIds: Set<string>
): OnlineGame {
  const players: Record<PlayerMark, OnlinePlayer | null> = {
    X: game.players.X
      ? {
          ...game.players.X,
          connected: presentUserIds.has(game.players.X.userId),
        }
      : null,
    O: game.players.O
      ? {
          ...game.players.O,
          connected: presentUserIds.has(game.players.O.userId),
        }
      : null,
  };

  let status = game.status;
  if (status === 'playing' || status === 'paused') {
    status =
      players.X?.connected && players.O?.connected ? 'playing' : 'paused';
  }

  return { ...game, players, status };
}
