import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server as SocketIOServer } from 'socket.io';
import { io as createClient } from 'socket.io-client';
import { createRoomService } from './room-service.js';
import type {
  Acknowledge,
  ClientToServerEvents,
  GameSnapshot,
  JoinRoomReply,
  ServerToClientEvents,
} from './types.js';
import type { Socket } from 'socket.io-client';

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type ServerReply<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function request<T>(
  emit: (acknowledge: Acknowledge<T>) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Timed out waiting for server acknowledgement.')),
      1500
    );
    emit((reply: ServerReply<T>) => {
      clearTimeout(timer);
      if (!reply.ok) {
        reject(new Error(reply.error));
      } else {
        resolve(reply.data);
      }
    });
  });
}

function waitForState(
  socket: TestSocket,
  predicate: (state: GameSnapshot) => boolean
): Promise<GameSnapshot> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('room:state', listener);
      reject(new Error('Timed out waiting for room state.'));
    }, 1500);
    const listener = (state: GameSnapshot) => {
      if (!predicate(state)) {
        return;
      }
      clearTimeout(timer);
      socket.off('room:state', listener);
      resolve(state);
    };
    socket.on('room:state', listener);
  });
}

async function createFixture(
  context: TestContext,
  reconnectGraceMs = 1000
) {
  const httpServer = createServer();
  const ioServer = new SocketIOServer(httpServer, {
    cors: { origin: '*' },
  });
  createRoomService(ioServer, { reconnectGraceMs, roomExpiryMs: 10_000 });

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(0, '127.0.0.1', resolve);
  });
  const address = httpServer.address() as AddressInfo;
  const clients: TestSocket[] = [];

  const connect = async (): Promise<TestSocket> => {
    const socket = createClient(`http://127.0.0.1:${address.port}`, {
      transports: ['websocket'],
      reconnection: false,
    }) as TestSocket;
    clients.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    return socket;
  };

  context.after(async () => {
    clients.forEach((socket) => socket.disconnect());
    await new Promise<void>((resolve) => ioServer.close(() => resolve()));
  });

  return { connect };
}

test('creates a six-character room, assigns marks, and synchronizes a win', async (t) => {
  const { connect } = await createFixture(t);
  const host = await connect();
  const guest = await connect();
  const created = await request<JoinRoomReply>((ack) =>
    host.emit('room:create', { name: 'Host' }, ack)
  );

  assert.match(created.snapshot.roomCode, /^[A-Z0-9]{6}$/);
  assert.equal(created.playerMark, 'X');

  const joined = await request<JoinRoomReply>((ack) =>
    guest.emit(
      'room:join',
      { roomCode: created.snapshot.roomCode, name: 'Guest' },
      ack
    )
  );
  assert.equal(joined.playerMark, 'O');
  assert.equal(joined.snapshot.status, 'playing');
  await assert.rejects(
    request<{ snapshot: GameSnapshot }>((ack) =>
      guest.emit('room:move', { index: 0 }, ack)
    ),
    /not your turn/i
  );

  const winState = waitForState(
    guest,
    (state) => state.status === 'won' && state.winner === 'X'
  );
  for (const [socket, index] of [
    [host, 0],
    [guest, 3],
    [host, 1],
    [guest, 4],
    [host, 2],
  ] as const) {
    await request<{ snapshot: GameSnapshot }>((ack) =>
      socket.emit('room:move', { index }, ack)
    );
  }

  const state = await winState;
  assert.equal(state.board[2], 'X');
  assert.equal(state.endReason, 'line');
});

test('detects a full-board draw', async (t) => {
  const { connect } = await createFixture(t);
  const host = await connect();
  const guest = await connect();
  const created = await request<JoinRoomReply>((ack) =>
    host.emit('room:create', { name: 'Host' }, ack)
  );
  await request<JoinRoomReply>((ack) =>
    guest.emit(
      'room:join',
      { roomCode: created.snapshot.roomCode, name: 'Guest' },
      ack
    )
  );

  const drawState = waitForState(host, (state) => state.status === 'draw');
  for (const [socket, index] of [
    [host, 0],
    [guest, 1],
    [host, 2],
    [guest, 4],
    [host, 3],
    [guest, 5],
    [host, 7],
    [guest, 6],
    [host, 8],
  ] as const) {
    await request<{ snapshot: GameSnapshot }>((ack) =>
      socket.emit('room:move', { index }, ack)
    );
  }

  assert.equal((await drawState).endReason, 'draw');
  assert.equal(
    (await request<GameSnapshot>((ack) => host.emit('room:reset', ack))).status,
    'playing'
  );
});

test('pauses on disconnect and restores a player with the same board', async (t) => {
  const { connect } = await createFixture(t);
  const host = await connect();
  const guest = await connect();
  const created = await request<JoinRoomReply>((ack) =>
    host.emit('room:create', { name: 'Host' }, ack)
  );
  await request<JoinRoomReply>((ack) =>
    guest.emit(
      'room:join',
      { roomCode: created.snapshot.roomCode, name: 'Guest' },
      ack
    )
  );
  await request<{ snapshot: GameSnapshot }>((ack) =>
    host.emit('room:move', { index: 0 }, ack)
  );

  const pausedState = waitForState(guest, (state) => state.status === 'paused');
  host.disconnect();
  await pausedState;

  const reconnectedHost = await connect();
  const restored = await request<JoinRoomReply>((ack) =>
    reconnectedHost.emit(
      'room:rejoin',
      {
        roomCode: created.snapshot.roomCode,
        playerToken: created.playerToken,
      },
      ack
    )
  );
  assert.equal(restored.snapshot.status, 'playing');
  assert.equal(restored.snapshot.board[0], 'X');
  assert.equal(restored.playerMark, 'X');
});

test('ends a match with a disconnect win after the grace period', async (t) => {
  const { connect } = await createFixture(t, 40);
  const host = await connect();
  const guest = await connect();
  const created = await request<JoinRoomReply>((ack) =>
    host.emit('room:create', { name: 'Host' }, ack)
  );
  await request<JoinRoomReply>((ack) =>
    guest.emit(
      'room:join',
      { roomCode: created.snapshot.roomCode, name: 'Guest' },
      ack
    )
  );

  const completedState = waitForState(
    guest,
    (state) => state.status === 'won' && state.endReason === 'disconnect'
  );
  host.disconnect();
  const state = await completedState;
  assert.equal(state.winner, 'O');
});
