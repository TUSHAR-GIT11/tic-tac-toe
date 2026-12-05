import 'dotenv/config';
import { createServer } from 'node:http';
import express from 'express';
import { Server } from 'socket.io';
import { createRoomService } from './room-service.js';
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from './types.js';

function readPositiveInteger(
  value: string | undefined,
  fallback: number,
  name: string
): number {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return parsed;
}

const port = readPositiveInteger(process.env.PORT, 3000, 'PORT');
const reconnectGraceMs = readPositiveInteger(
  process.env.RECONNECT_GRACE_MS,
  60_000,
  'RECONNECT_GRACE_MS'
);
const allowedOrigins = (process.env.CLIENT_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();
app.get('/health', (_request, response) => {
  response.json({ status: 'ok' });
});

const httpServer = createServer(app);
const io = new Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>(httpServer, {
  cors: {
    origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
    methods: ['GET', 'POST'],
  },
});

createRoomService(io, { reconnectGraceMs });

httpServer.listen(port, '0.0.0.0', () => {
  console.log(`XO Arena multiplayer server listening on port ${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    io.close(() => {
      console.log('Multiplayer server stopped.');
      process.exit(0);
    });
  });
}
