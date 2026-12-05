import { randomBytes, randomInt } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import {
  createEmptyBoard,
  getOutcome,
  type BoardCell,
  type PlayerMark,
} from './game-rules.js';
import type {
  ClientToServerEvents,
  GameSnapshot,
  InterServerEvents,
  OnlinePlayer,
  ServerToClientEvents,
  SocketData,
} from './types.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;
const ROOM_EXPIRY_MS = 10 * 60 * 1000;
const MARKS: PlayerMark[] = ['X', 'O'];

type InternalPlayer = OnlinePlayer & {
  token: string;
  socketId: string | null;
  disconnectTimer: NodeJS.Timeout | null;
};

type Room = {
  code: string;
  board: BoardCell[];
  currentPlayer: PlayerMark;
  players: Record<PlayerMark, InternalPlayer | null>;
  status: GameSnapshot['status'];
  winner: PlayerMark | null;
  endReason: GameSnapshot['endReason'];
  round: number;
  expiryTimer: NodeJS.Timeout | null;
};

type RoomSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;
type RoomServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

type RoomServiceOptions = {
  reconnectGraceMs?: number;
  roomExpiryMs?: number;
};

function makeRoomCode(): string {
  return Array.from({ length: ROOM_CODE_LENGTH }, () =>
    ROOM_CODE_ALPHABET.charAt(randomInt(ROOM_CODE_ALPHABET.length))
  ).join('');
}

function makePlayer(name: string | undefined): InternalPlayer {
  const cleanedName =
    typeof name === 'string'
      ? name.replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ')
      : '';

  return {
    name: cleanedName.slice(0, 24) || 'Player',
    token: randomBytes(24).toString('hex'),
    socketId: null,
    connected: false,
    disconnectTimer: null,
  };
}

function toSnapshot(room: Room): GameSnapshot {
  return {
    roomCode: room.code,
    board: [...room.board],
    currentPlayer: room.currentPlayer,
    players: {
      X: room.players.X
        ? { name: room.players.X.name, connected: room.players.X.connected }
        : null,
      O: room.players.O
        ? { name: room.players.O.name, connected: room.players.O.connected }
        : null,
    },
    status: room.status,
    winner: room.winner,
    endReason: room.endReason,
    round: room.round,
  };
}

function oppositeMark(mark: PlayerMark): PlayerMark {
  return mark === 'X' ? 'O' : 'X';
}

export function createRoomService(
  io: RoomServer,
  options: RoomServiceOptions = {}
) {
  const rooms = new Map<string, Room>();
  const reconnectGraceMs = options.reconnectGraceMs ?? 60_000;
  const roomExpiryMs = options.roomExpiryMs ?? ROOM_EXPIRY_MS;

  function clearDisconnectTimer(player: InternalPlayer): void {
    if (player.disconnectTimer) {
      clearTimeout(player.disconnectTimer);
      player.disconnectTimer = null;
    }
  }

  function clearExpiryTimer(room: Room): void {
    if (room.expiryTimer) {
      clearTimeout(room.expiryTimer);
      room.expiryTimer = null;
    }
  }

  function emitState(room: Room): void {
    io.to(room.code).emit('room:state', toSnapshot(room));
  }

  function scheduleExpiry(room: Room): void {
    clearExpiryTimer(room);
    room.expiryTimer = setTimeout(() => {
      if (rooms.get(room.code) !== room) {
        return;
      }

      if (room.status === 'waiting') {
        room.status = 'abandoned';
        emitState(room);
      }
      rooms.delete(room.code);
    }, roomExpiryMs);
    room.expiryTimer.unref();
  }

  function markSocketAsPlayer(
    socket: RoomSocket,
    room: Room,
    player: InternalPlayer
  ): void {
    clearDisconnectTimer(player);
    clearExpiryTimer(room);
    player.socketId = socket.id;
    player.connected = true;
    socket.data.roomCode = room.code;
    socket.data.playerToken = player.token;
    void socket.join(room.code);
  }

  function getPlayer(
    socket: RoomSocket
  ): { room: Room; mark: PlayerMark; player: InternalPlayer } {
    const roomCode = socket.data.roomCode;
    const playerToken = socket.data.playerToken;
    const room = roomCode ? rooms.get(roomCode) : undefined;
    if (!room || !playerToken) {
      throw new Error('You are not connected to an active room.');
    }

    const mark = MARKS.find(
      (candidate) =>
        room.players[candidate]?.token === playerToken &&
        room.players[candidate]?.socketId === socket.id
    );
    if (!mark) {
      throw new Error('Your room session is no longer active. Rejoin the room.');
    }

    const player = room.players[mark];
    if (!player) {
      throw new Error('Your player slot is no longer available.');
    }
    return { room, mark, player };
  }

  function finishGame(
    room: Room,
    outcome: {
      status: 'won' | 'draw';
      winner: PlayerMark | null;
      endReason: 'line' | 'draw' | 'disconnect';
    }
  ): void {
    room.status = outcome.status;
    room.winner = outcome.winner;
    room.endReason = outcome.endReason;
    emitState(room);
    scheduleExpiry(room);
  }

  function handleDisconnect(socket: RoomSocket): void {
    const roomCode = socket.data.roomCode;
    const room = roomCode ? rooms.get(roomCode) : undefined;
    const token = socket.data.playerToken;
    const player = room
      ? MARKS.map((mark) => room.players[mark]).find(
          (candidate) =>
            candidate !== null &&
            candidate.token === token &&
            candidate.socketId === socket.id
        )
      : undefined;
    if (!room || !player) {
      return;
    }

    player.connected = false;
    player.socketId = null;
    if (room.status === 'playing') {
      room.status = 'paused';
    }
    emitState(room);

    player.disconnectTimer = setTimeout(() => {
      if (player.connected || rooms.get(room.code) !== room) {
        return;
      }

      if (room.status === 'paused') {
        const disconnectedMark = MARKS.find(
          (mark) => room.players[mark] === player
        );
        if (!disconnectedMark) {
          room.status = 'abandoned';
          room.endReason = 'disconnect';
          emitState(room);
          scheduleExpiry(room);
          return;
        }

        const winner = oppositeMark(disconnectedMark);
        if (room.players[winner]) {
          finishGame(room, {
            status: 'won',
            winner,
            endReason: 'disconnect',
          });
        } else {
          room.status = 'abandoned';
          room.endReason = 'disconnect';
          emitState(room);
          scheduleExpiry(room);
        }
      } else if (room.status === 'waiting') {
        room.status = 'abandoned';
        room.endReason = 'disconnect';
        emitState(room);
        scheduleExpiry(room);
      } else {
        scheduleExpiry(room);
      }
    }, reconnectGraceMs);
    player.disconnectTimer.unref();
  }

  io.on('connection', (socket) => {
    socket.on('room:create', ({ name } = {}, acknowledge) => {
      let roomCode = makeRoomCode();
      while (rooms.has(roomCode)) {
        roomCode = makeRoomCode();
      }

      const player = makePlayer(name);
      const room: Room = {
        code: roomCode,
        board: createEmptyBoard(),
        currentPlayer: 'X',
        players: { X: player, O: null },
        status: 'waiting',
        winner: null,
        endReason: null,
        round: 1,
        expiryTimer: null,
      };
      rooms.set(roomCode, room);
      markSocketAsPlayer(socket, room, player);
      scheduleExpiry(room);
      acknowledge({
        ok: true,
        data: {
          snapshot: toSnapshot(room),
          playerToken: player.token,
          playerMark: 'X',
        },
      });
    });

    socket.on('room:join', ({ roomCode: inputCode, name } = {}, acknowledge) => {
      const roomCode =
        typeof inputCode === 'string' ? inputCode.trim().toUpperCase() : '';
      const room = rooms.get(roomCode);
      if (!room) {
        acknowledge({
          ok: false,
          error: 'Room not found. Check the code and try again.',
        });
        return;
      }
      if (room.status !== 'waiting' || room.players.O) {
        acknowledge({
          ok: false,
          error: 'This room already has two players or has finished.',
        });
        return;
      }

      const player = makePlayer(name);
      room.players.O = player;
      room.status = 'playing';
      markSocketAsPlayer(socket, room, player);
      emitState(room);
      acknowledge({
        ok: true,
        data: {
          snapshot: toSnapshot(room),
          playerToken: player.token,
          playerMark: 'O',
        },
      });
    });

    socket.on(
      'room:rejoin',
      ({ roomCode: inputCode, playerToken } = {}, acknowledge) => {
        const roomCode =
          typeof inputCode === 'string' ? inputCode.trim().toUpperCase() : '';
        const room = rooms.get(roomCode);
        if (!room) {
          acknowledge({
            ok: false,
            error: 'Room not found. It may have expired.',
          });
          return;
        }

        const mark = MARKS.find(
          (candidate) => room.players[candidate]?.token === playerToken
        );
        const player = mark ? room.players[mark] : null;
        if (!mark || !player) {
          acknowledge({
            ok: false,
            error: 'This device is not a player in that room.',
          });
          return;
        }

        markSocketAsPlayer(socket, room, player);
        if (
          room.status === 'paused' &&
          room.players.X?.connected &&
          room.players.O?.connected
        ) {
          room.status = 'playing';
        } else if (room.status === 'won' || room.status === 'draw') {
          scheduleExpiry(room);
        }
        emitState(room);
        acknowledge({
          ok: true,
          data: {
            snapshot: toSnapshot(room),
            playerToken: player.token,
            playerMark: mark,
          },
        });
      }
    );

    socket.on('room:move', (payload, acknowledge) => {
      try {
        const { room, mark } = getPlayer(socket);
        const index = payload?.index;
        if (room.status !== 'playing') {
          throw new Error('The game is not currently accepting moves.');
        }
        if (
          typeof index !== 'number' ||
          !Number.isInteger(index) ||
          index < 0 ||
          index > 8
        ) {
          throw new Error('Choose a valid square.');
        }
        if (room.currentPlayer !== mark) {
          throw new Error('It is not your turn.');
        }
        if (room.board[index] !== null) {
          throw new Error('That square is already occupied.');
        }

        room.board[index] = mark;
        const outcome = getOutcome(room.board);
        if (outcome.status === 'playing') {
          room.currentPlayer = oppositeMark(mark);
        } else {
          finishGame(room, outcome);
        }
        emitState(room);
        acknowledge({ ok: true, data: { snapshot: toSnapshot(room) } });
      } catch (error) {
        acknowledge({
          ok: false,
          error:
            error instanceof Error ? error.message : 'The move was rejected.',
        });
      }
    });

    socket.on('room:reset', (acknowledge) => {
      try {
        const { room } = getPlayer(socket);
        if (room.status !== 'won' && room.status !== 'draw') {
          throw new Error('Finish the current game before starting a rematch.');
        }
        if (!room.players.X?.connected || !room.players.O?.connected) {
          throw new Error('Both players must be connected to start a rematch.');
        }

        clearExpiryTimer(room);
        room.board = createEmptyBoard();
        room.currentPlayer = 'X';
        room.status = 'playing';
        room.winner = null;
        room.endReason = null;
        room.round += 1;
        emitState(room);
        acknowledge({ ok: true, data: toSnapshot(room) });
      } catch (error) {
        acknowledge({
          ok: false,
          error:
            error instanceof Error ? error.message : 'Unable to start a rematch.',
        });
      }
    });

    socket.on('room:leave', (acknowledge) => {
      try {
        const { room, mark, player } = getPlayer(socket);
        clearDisconnectTimer(player);
        player.connected = false;
        player.socketId = null;

        const winner = oppositeMark(mark);
        if (room.status === 'playing' || room.status === 'paused') {
          if (room.players[winner]?.connected) {
            finishGame(room, {
              status: 'won',
              winner,
              endReason: 'disconnect',
            });
          } else {
            room.status = 'abandoned';
            room.endReason = 'disconnect';
            emitState(room);
            scheduleExpiry(room);
          }
        } else if (room.status === 'waiting') {
          room.status = 'abandoned';
          room.endReason = 'disconnect';
          emitState(room);
          scheduleExpiry(room);
        }

        void socket.leave(room.code);
        socket.data.roomCode = undefined;
        socket.data.playerToken = undefined;
        acknowledge({ ok: true, data: null });
      } catch (error) {
        acknowledge({
          ok: false,
          error:
            error instanceof Error ? error.message : 'Unable to leave the room.',
        });
      }
    });

    socket.on('disconnect', () => handleDisconnect(socket));
  });

  return { rooms };
}
