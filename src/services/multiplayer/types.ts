import type {
  BoardCell,
  PlayerMark,
} from '@/components/game/tic-tac-toe-board';

export type GameStatus =
  | 'waiting'
  | 'playing'
  | 'paused'
  | 'won'
  | 'draw'
  | 'abandoned';

export type GameSnapshot = {
  roomCode: string;
  board: BoardCell[];
  currentPlayer: PlayerMark;
  players: Record<PlayerMark, { name: string; connected: boolean } | null>;
  status: GameStatus;
  winner: PlayerMark | null;
  endReason: 'line' | 'draw' | 'disconnect' | null;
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
    payload: { name: string },
    acknowledge: Acknowledge<JoinRoomReply>
  ) => void;
  'room:join': (
    payload: { roomCode: string; name: string },
    acknowledge: Acknowledge<JoinRoomReply>
  ) => void;
  'room:rejoin': (
    payload: { roomCode: string; playerToken: string },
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

export type StoredRoomCredentials = {
  roomCode: string;
  playerToken: string;
};

export type OnlineGame = GameSnapshot & {
  myMark: PlayerMark;
};
