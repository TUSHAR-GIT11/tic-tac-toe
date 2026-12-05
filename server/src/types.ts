import type { BoardCell, PlayerMark } from './game-rules.js';

export type GameStatus =
  | 'waiting'
  | 'playing'
  | 'paused'
  | 'won'
  | 'draw'
  | 'abandoned';

export type GameEndReason = 'line' | 'draw' | 'disconnect' | null;

export type OnlinePlayer = {
  name: string;
  connected: boolean;
};

export type GameSnapshot = {
  roomCode: string;
  board: BoardCell[];
  currentPlayer: PlayerMark;
  players: Record<PlayerMark, OnlinePlayer | null>;
  status: GameStatus;
  winner: PlayerMark | null;
  endReason: GameEndReason;
  round: number;
};

export type JoinRoomReply = {
  snapshot: GameSnapshot;
  playerToken: string;
  playerMark: PlayerMark;
};

export type ServerReply<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type Acknowledge<T> = (reply: ServerReply<T>) => void;

export interface ClientToServerEvents {
  'room:create': (
    payload: { name?: string },
    acknowledge: Acknowledge<JoinRoomReply>
  ) => void;
  'room:join': (
    payload: { roomCode?: string; name?: string },
    acknowledge: Acknowledge<JoinRoomReply>
  ) => void;
  'room:rejoin': (
    payload: { roomCode?: string; playerToken?: string },
    acknowledge: Acknowledge<JoinRoomReply>
  ) => void;
  'room:move': (
    payload: { index: number },
    acknowledge: Acknowledge<{ snapshot: GameSnapshot }>
  ) => void;
  'room:reset': (acknowledge: Acknowledge<GameSnapshot>) => void;
  'room:leave': (acknowledge: Acknowledge<null>) => void;
}

export interface ServerToClientEvents {
  'room:state': (snapshot: GameSnapshot) => void;
}

export interface InterServerEvents {}

export type SocketData = {
  roomCode?: string;
  playerToken?: string;
};
