import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type {
  Acknowledge,
  ClientToServerEvents,
  GameSnapshot,
  JoinRoomReply,
  ServerToClientEvents,
} from './types';

export type MultiplayerSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>;

export function getMultiplayerServerUrl(): string | null {
  const url = process.env.EXPO_PUBLIC_MULTIPLAYER_SERVER_URL?.trim();
  return url ? url.replace(/\/+$/, '') : null;
}

export function createMultiplayerSocket(url: string): MultiplayerSocket {
  return io(url, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
    transports: ['websocket', 'polling'],
  }) as MultiplayerSocket;
}

function request<T>(emit: (acknowledge: Acknowledge<T>) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('The server did not respond. Please try again.'));
    }, 10000);

    emit((reply) => {
      clearTimeout(timeout);
      if (!reply.ok) {
        reject(new Error(reply.error));
        return;
      }
      resolve(reply.data);
    });
  });
}

export function createRoom(
  socket: MultiplayerSocket,
  name: string
): Promise<JoinRoomReply> {
  return request((acknowledge) =>
    socket.emit('room:create', { name }, acknowledge)
  );
}

export function joinRoom(
  socket: MultiplayerSocket,
  roomCode: string,
  name: string
): Promise<JoinRoomReply> {
  return request((acknowledge) =>
    socket.emit('room:join', { roomCode, name }, acknowledge)
  );
}

export function rejoinRoom(
  socket: MultiplayerSocket,
  credentials: { roomCode: string; playerToken: string }
): Promise<JoinRoomReply> {
  return request((acknowledge) =>
    socket.emit('room:rejoin', credentials, acknowledge)
  );
}

export function makeMove(
  socket: MultiplayerSocket,
  index: number
): Promise<{ snapshot: GameSnapshot }> {
  return request((acknowledge) =>
    socket.emit('room:move', { index }, acknowledge)
  );
}

export function resetRoom(socket: MultiplayerSocket): Promise<GameSnapshot> {
  return request((acknowledge) => socket.emit('room:reset', acknowledge));
}

export function leaveRoom(socket: MultiplayerSocket): Promise<null> {
  return request((acknowledge) => socket.emit('room:leave', acknowledge));
}
