import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlayerMark } from '@/components/game/tic-tac-toe-board';
import {
  createMultiplayerSocket,
  createRoom as createRoomRequest,
  getMultiplayerServerUrl,
  joinRoom as joinRoomRequest,
  leaveRoom as leaveRoomRequest,
  makeMove,
  rejoinRoom,
  resetRoom,
} from '@/services/multiplayer/socket';
import type {
  GameSnapshot,
  JoinRoomReply,
  OnlineGame,
  StoredRoomCredentials,
} from '@/services/multiplayer/types';
import type { MultiplayerSocket } from '@/services/multiplayer/socket';

const SESSION_STORAGE_KEY = '@xo-arena/online-session';

type ConnectionState = 'connecting' | 'connected' | 'disconnected';

function isStoredCredentials(value: unknown): value is StoredRoomCredentials {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const credentials = value as Partial<StoredRoomCredentials>;
  return (
    typeof credentials.roomCode === 'string' &&
    typeof credentials.playerToken === 'string'
  );
}

export function useOnlineGame() {
  const socketRef = useRef<MultiplayerSocket | null>(null);
  const credentialsRef = useRef<
    (StoredRoomCredentials & { myMark: PlayerMark }) | null
  >(null);
  const [game, setGame] = useState<OnlineGame | null>(null);
  const [connection, setConnection] =
    useState<ConnectionState>('connecting');
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const acceptRoomReply = useCallback(async (reply: JoinRoomReply) => {
    const credentials = {
      roomCode: reply.snapshot.roomCode,
      playerToken: reply.playerToken,
      myMark: reply.playerMark,
    };
    credentialsRef.current = credentials;
    setGame({ ...reply.snapshot, myMark: reply.playerMark });
    await AsyncStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        roomCode: credentials.roomCode,
        playerToken: credentials.playerToken,
      } satisfies StoredRoomCredentials)
    );
  }, []);

  const reconnectRoom = useCallback(
    async (socket: MultiplayerSocket, credentials: StoredRoomCredentials) => {
      try {
        const reply = await rejoinRoom(socket, credentials);
        await acceptRoomReply(reply);
        setErrorMessage(null);
      } catch (error) {
        credentialsRef.current = null;
        setGame(null);
        const requestError =
          error instanceof Error ? error.message : 'Unable to rejoin the room.';
        try {
          await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
          setErrorMessage(requestError);
        } catch (storageError) {
          setErrorMessage(
            `${requestError} Could not clear the saved room: ${
              storageError instanceof Error
                ? storageError.message
                : 'storage error'
            }`
          );
        }
      }
    },
    [acceptRoomReply]
  );

  useEffect(() => {
    let active = true;
    let socket: MultiplayerSocket | null = null;
    let storedCredentials: StoredRoomCredentials | null = null;

    const connect = async () => {
      const serverUrl = getMultiplayerServerUrl();
      if (!serverUrl) {
        setConnection('disconnected');
        setErrorMessage(
          'Online play is not configured. Set EXPO_PUBLIC_MULTIPLAYER_SERVER_URL in your app environment.'
        );
        return;
      }

      try {
        const savedValue = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
        if (savedValue) {
          const parsed: unknown = JSON.parse(savedValue);
          if (isStoredCredentials(parsed)) {
            storedCredentials = parsed;
          } else {
            await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
          }
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? `Unable to restore the previous room: ${error.message}`
              : 'Unable to restore the previous room.'
          );
        }
      }

      if (!active) {
        return;
      }

      socket = createMultiplayerSocket(serverUrl);
      socketRef.current = socket;
      socket.on('connect', () => {
        setConnection('connected');
        const credentials = credentialsRef.current ?? storedCredentials;
        if (credentials) {
          void reconnectRoom(socket!, credentials);
        } else {
          setErrorMessage(null);
        }
      });
      socket.on('disconnect', () => setConnection('disconnected'));
      socket.on('connect_error', () => {
        setConnection('disconnected');
        setErrorMessage('Could not connect to the multiplayer server.');
      });
      socket.on('room:state', (snapshot: GameSnapshot) => {
        const mark = credentialsRef.current?.myMark;
        if (mark) {
          setGame({ ...snapshot, myMark: mark });
        }
      });
      socket.connect();
    };

    void connect();

    return () => {
      active = false;
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [reconnectRoom]);

  const requestJoin = useCallback(
    async (action: (socket: MultiplayerSocket) => Promise<JoinRoomReply>) => {
      const socket = socketRef.current;
      if (!socket?.connected) {
        setErrorMessage('Waiting for a connection to the multiplayer server.');
        return;
      }

      setIsBusy(true);
      setErrorMessage(null);
      try {
        await acceptRoomReply(await action(socket));
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Unable to open the room.'
        );
      } finally {
        setIsBusy(false);
      }
    },
    [acceptRoomReply]
  );

  const createRoom = useCallback(
    (name: string) =>
      requestJoin((socket) => createRoomRequest(socket, name.trim() || 'Player')),
    [requestJoin]
  );

  const joinRoom = useCallback(
    (roomCode: string, name: string) =>
      requestJoin((socket) =>
        joinRoomRequest(socket, roomCode.trim().toUpperCase(), name.trim() || 'Player')
      ),
    [requestJoin]
  );

  const playMove = useCallback(
    async (index: number) => {
      const socket = socketRef.current;
      if (!socket?.connected || isBusy) {
        return;
      }

      setIsBusy(true);
      setErrorMessage(null);
      try {
        const result = await makeMove(socket, index);
        const myMark = credentialsRef.current?.myMark;
        if (myMark) {
          setGame({ ...result.snapshot, myMark });
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'That move was not accepted.'
        );
      } finally {
        setIsBusy(false);
      }
    },
    [isBusy]
  );

  const requestRematch = useCallback(async () => {
    const socket = socketRef.current;
    if (!socket?.connected || isBusy) {
      return;
    }

    setIsBusy(true);
    setErrorMessage(null);
    try {
      const snapshot = await resetRoom(socket);
      const myMark = credentialsRef.current?.myMark;
      if (myMark) {
        setGame({ ...snapshot, myMark });
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to start a rematch.'
      );
    } finally {
      setIsBusy(false);
    }
  }, [isBusy]);

  const leaveRoom = useCallback(async () => {
    const socket = socketRef.current;
    if (!socket?.connected || isBusy) {
      return;
    }

    setIsBusy(true);
    setErrorMessage(null);
    try {
      await leaveRoomRequest(socket);
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
      credentialsRef.current = null;
      setGame(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to leave the room.'
      );
    } finally {
      setIsBusy(false);
    }
  }, [isBusy]);

  return {
    connection,
    createRoom,
    errorMessage,
    game,
    isBusy,
    joinRoom,
    leaveRoom,
    playMove,
    requestRematch,
  };
}
