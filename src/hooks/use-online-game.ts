import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { PlayerMark } from '@/components/game/tic-tac-toe-board';
import {
  applyPresence,
  claimDisconnectWin,
  createRoom as createRoomRequest,
  gameFromBroadcast,
  joinRoom as joinRoomRequest,
  leaveRoom as leaveRoomRequest,
  makeMove,
  readPresentUserIds,
  removeMultiplayerRoomChannel,
  rejoinRoom,
  resetRoom,
  subscribeMultiplayerRoomChannel,
  touchRoom,
} from '@/services/multiplayer/supabase-rooms';
import type {
  OnlineGame,
  StoredRoomCredentials,
} from '@/services/multiplayer/supabase-rooms';
import { supabase } from '@/services/supabase/client';
import { haptics } from '@/utils/haptics';

const SESSION_STORAGE_KEY = '@xo-arena/online-session';
const HEARTBEAT_INTERVAL_MS = 20_000;
const DISCONNECT_GRACE_MS = 60_000;

type ConnectionState = 'connecting' | 'connected' | 'disconnected';
type RoomCredentials = StoredRoomCredentials & {
  myMark: PlayerMark;
  roomId: string;
};

function isStoredCredentials(value: unknown): value is StoredRoomCredentials {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const credentials = value as Partial<StoredRoomCredentials>;
  return (
    typeof credentials.roomCode === 'string' &&
    /^[A-Z0-9]{6}$/.test(credentials.roomCode)
  );
}

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useOnlineGame() {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const channelTopicRef = useRef<string | null>(null);
  const channelGenerationRef = useRef(0);
  const focusGenerationRef = useRef(0);
  const credentialsRef = useRef<RoomCredentials | null>(null);
  const userIdRef = useRef<string | null>(null);
  const gameRef = useRef<OnlineGame | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const disconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [game, setGame] = useState<OnlineGame | null>(null);
  const [connection, setConnection] =
    useState<ConnectionState>('connecting');
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateGame = useCallback(
    (update: (current: OnlineGame | null) => OnlineGame | null) => {
      const next = update(gameRef.current);
      gameRef.current = next;
      setGame(next);
    },
    []
  );

  const clearRoomTimers = useCallback(() => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
    if (disconnectTimerRef.current) {
      clearTimeout(disconnectTimerRef.current);
      disconnectTimerRef.current = null;
    }
  }, []);

  const stopRoomChannel = useCallback(async () => {
    channelGenerationRef.current += 1;
    clearRoomTimers();
    const channel = channelRef.current;
    channelRef.current = null;
    channelTopicRef.current = null;
    if (channel) {
      await removeMultiplayerRoomChannel(channel);
    }
  }, [clearRoomTimers]);

  const refreshPresence = useCallback((channel: RealtimeChannel) => {
    const presentUserIds = readPresentUserIds(channel);
    updateGame((current) =>
      current ? applyPresence(current, presentUserIds) : current
    );
    return presentUserIds;
  }, [updateGame]);

  const scheduleDisconnectClaim = useCallback(
    (channel: RealtimeChannel) => {
      const current = gameRef.current;
      if (!current || (current.status !== 'playing' && current.status !== 'paused')) {
        if (disconnectTimerRef.current) {
          clearTimeout(disconnectTimerRef.current);
          disconnectTimerRef.current = null;
        }
        return;
      }

      const opponentMark = current.myMark === 'X' ? 'O' : 'X';
      const opponent = current.players[opponentMark];
      if (
        !opponent ||
        readPresentUserIds(channel).has(opponent.userId)
      ) {
        if (disconnectTimerRef.current) {
          clearTimeout(disconnectTimerRef.current);
          disconnectTimerRef.current = null;
        }
        return;
      }
      if (disconnectTimerRef.current) {
        return;
      }

      const roomCode = current.roomCode;
      const attemptClaim = () => {
        disconnectTimerRef.current = null;
        void claimDisconnectWin(roomCode)
          .then((result) => {
            if (result) {
              if (channelRef.current !== channel) {
                return;
              }
              const activeChannel = channelRef.current;
              updateGame(() =>
                activeChannel
                  ? applyPresence(result, readPresentUserIds(activeChannel))
                  : result
              );
            } else if (channelRef.current === channel) {
              const latest = gameRef.current;
              const latestOpponent =
                latest?.players[latest.myMark === 'X' ? 'O' : 'X'];
              if (
                latest &&
                latest.roomCode === roomCode &&
                (latest.status === 'playing' || latest.status === 'paused') &&
                latestOpponent &&
                !latestOpponent.connected
              ) {
                disconnectTimerRef.current = setTimeout(
                  attemptClaim,
                  HEARTBEAT_INTERVAL_MS
                );
              }
            }
          })
          .catch((error: unknown) => {
            if (channelRef.current !== channel) {
              return;
            }
            setErrorMessage(
              errorText(error, 'Unable to verify the opponent connection.')
            );
          });
      };
      disconnectTimerRef.current = setTimeout(
        attemptClaim,
        DISCONNECT_GRACE_MS
      );
    },
    [updateGame]
  );

  const startRoomChannel = useCallback(
    async (room: OnlineGame, userId: string, focusGeneration: number) => {
      const topic = `xo-room:${room.roomId}`;
      if (channelRef.current && channelTopicRef.current === topic) {
        return;
      }
      const generation = ++channelGenerationRef.current;
      const previousChannel = channelRef.current;
      channelRef.current = null;
      channelTopicRef.current = null;
      clearRoomTimers();
      if (previousChannel) {
        await removeMultiplayerRoomChannel(previousChannel);
      }
      if (
        generation !== channelGenerationRef.current ||
        focusGeneration !== focusGenerationRef.current
      ) {
        return;
      }

      let channel: RealtimeChannel | null = null;
      await subscribeMultiplayerRoomChannel(room.roomId, userId, {
        isCurrent: () =>
          generation === channelGenerationRef.current &&
          focusGeneration === focusGenerationRef.current,
        onChannelCreated: (createdChannel) => {
          channel = createdChannel;
          channelRef.current = createdChannel;
          channelTopicRef.current = topic;
        },
        onRoomState: (message) => {
          const activeChannel = channel;
          if (!activeChannel || channelRef.current !== activeChannel) {
            return;
          }
          const myMark = credentialsRef.current?.myMark;
          if (!myMark) {
            return;
          }
          try {
            updateGame((current) => {
              if (!current) {
                return current;
              }
              const next = gameFromBroadcast(message, myMark, current);
              return applyPresence(
                next,
                readPresentUserIds(activeChannel)
              );
            });
            scheduleDisconnectClaim(activeChannel);
          } catch (error) {
            setErrorMessage(
              errorText(error, 'Received an invalid multiplayer room update.')
            );
          }
        },
        onPresenceChange: () => {
          const activeChannel = channel;
          if (!activeChannel || channelRef.current !== activeChannel) {
            return;
          }
          refreshPresence(activeChannel);
          scheduleDisconnectClaim(activeChannel);
        },
        onSubscribeStatus: (status, error) => {
          const activeChannel = channel;
          if (!activeChannel || channelRef.current !== activeChannel) {
            return;
          }
          if (status === 'SUBSCRIBED') {
            setConnection('connected');
            setErrorMessage((current) => {
              if (
                current?.startsWith('Realtime connection failed:') ||
                current?.startsWith(
                  'Could not remove the previous Realtime channel'
                ) ||
                current?.startsWith(
                  'Unable to close the previous room channel.'
                )
              ) {
                return null;
              }
              return current;
            });
            void activeChannel
              .track({
                userId,
                name: room.players[room.myMark]?.name ?? 'Player',
                mark: room.myMark,
              })
              .then(() => {
                if (channelRef.current !== activeChannel) {
                  return;
                }
                if (!heartbeatTimerRef.current) {
                  heartbeatTimerRef.current = setInterval(() => {
                    const credentials = credentialsRef.current;
                    if (credentials && channelRef.current === activeChannel) {
                      void touchRoom(credentials.roomCode).catch(
                        (heartbeatError: unknown) => {
                          if (
                            credentialsRef.current?.roomCode !==
                              credentials.roomCode ||
                            channelRef.current !== activeChannel
                          ) {
                            return;
                          }
                          setConnection('disconnected');
                          setErrorMessage(
                            errorText(
                              heartbeatError,
                              'Unable to refresh your room connection.'
                            )
                          );
                        }
                      );
                    }
                  }, HEARTBEAT_INTERVAL_MS);
                }
                const credentials = credentialsRef.current;
                if (credentials) {
                  void touchRoom(credentials.roomCode).catch(
                    (heartbeatError: unknown) => {
                      if (
                        credentialsRef.current?.roomCode !==
                          credentials.roomCode ||
                        channelRef.current !== activeChannel
                      ) {
                        return;
                      }
                      setConnection('disconnected');
                      setErrorMessage(
                        errorText(
                          heartbeatError,
                          'Unable to refresh your room connection.'
                        )
                      );
                    }
                  );
                }
              })
              .catch((trackError: unknown) => {
                if (channelRef.current !== activeChannel) {
                  return;
                }
                setConnection('disconnected');
                setErrorMessage(
                  errorText(trackError, 'Unable to publish your room presence.')
                );
              });
          } else if (
            status === 'CHANNEL_ERROR' ||
            status === 'TIMED_OUT' ||
            status === 'CLOSED'
          ) {
            setConnection('disconnected');
            setErrorMessage(
              error
                ? `Realtime connection failed: ${error.message}`
                : 'Realtime room connection closed.'
            );
          }
        },
      });
    },
    [clearRoomTimers, refreshPresence, scheduleDisconnectClaim, updateGame]
  );

  const acceptRoom = useCallback(
    async (room: OnlineGame, focusGeneration: number) => {
      if (focusGeneration !== focusGenerationRef.current) {
        return;
      }
      const userId = userIdRef.current;
      if (!userId) {
        throw new Error('You must be signed in to play online.');
      }
      const credentials = {
        roomCode: room.roomCode,
        roomId: room.roomId,
        myMark: room.myMark,
      };
      credentialsRef.current = credentials;
      updateGame(() => room);
      try {
        await AsyncStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            roomCode: credentials.roomCode,
          } satisfies StoredRoomCredentials)
        );
      } catch (error) {
        setErrorMessage(
          `The room is open, but its details could not be saved: ${errorText(
            error,
            'storage error'
          )}`
        );
      }
      if (focusGeneration !== focusGenerationRef.current) {
        return;
      }
      await startRoomChannel(room, userId, focusGeneration);
    },
    [startRoomChannel, updateGame]
  );

  const restoreRoom = useCallback(async (focusGeneration: number) => {
    const isCurrent = () =>
      focusGeneration === focusGenerationRef.current;

    try {
      const savedValue = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
      if (!isCurrent()) {
        return;
      }
      if (!savedValue) {
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(savedValue);
      } catch {
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        if (isCurrent()) {
          setErrorMessage('The saved room details were invalid and have been cleared.');
        }
        return;
      }
      if (!isStoredCredentials(parsed)) {
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        if (isCurrent()) {
          setErrorMessage('The saved room details were invalid and have been cleared.');
        }
        return;
      }

      let room: OnlineGame;
      try {
        room = await rejoinRoom(parsed.roomCode);
      } catch (error) {
        if (!isCurrent()) {
          return;
        }
        credentialsRef.current = null;
        updateGame(() => null);
        const requestError = errorText(error, 'Unable to rejoin the room.');
        try {
          await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
          if (isCurrent()) {
            setErrorMessage(requestError);
          }
        } catch (storageError) {
          if (isCurrent()) {
            setErrorMessage(
              `${requestError} Could not clear the saved room: ${errorText(
                storageError,
                'storage error'
              )}`
            );
          }
        }
        return;
      }

      if (!isCurrent()) {
        return;
      }
      try {
        await acceptRoom(room, focusGeneration);
      } catch (error) {
        if (isCurrent()) {
          setErrorMessage(errorText(error, 'Unable to reconnect to the room.'));
        }
      }
    } catch (error) {
      if (isCurrent()) {
        setErrorMessage(
          errorText(error, 'Unable to restore the saved room details.')
        );
      }
    }
  }, [acceptRoom, updateGame]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const focusGeneration = ++focusGenerationRef.current;
      const isCurrent = () =>
        active && focusGeneration === focusGenerationRef.current;
      setConnection('connecting');

      const connect = async () => {
        try {
          const { data, error } = await supabase.auth.getUser();
          if (!isCurrent()) {
            return;
          }
          if (error) {
            throw new Error(error.message);
          }
          if (!data.user) {
            throw new Error('Sign in before starting an online game.');
          }

          const { error: databaseError } = await supabase
            .from('multiplayer_rooms')
            .select('id')
            .limit(1);
          if (databaseError) {
            throw new Error(
              `Supabase multiplayer is unavailable: ${databaseError.message}`
            );
          }
          if (!isCurrent()) {
            return;
          }
          userIdRef.current = data.user.id;
          setConnection('connected');
          await restoreRoom(focusGeneration);
        } catch (error) {
          if (isCurrent()) {
            setConnection('disconnected');
            setErrorMessage(
              errorText(error, 'Could not connect to Supabase multiplayer.')
            );
          }
        }
      };

      void connect();

      return () => {
        active = false;
        focusGenerationRef.current += 1;
        userIdRef.current = null;
        void stopRoomChannel().catch((error: unknown) => {
          setErrorMessage(
            errorText(error, 'Unable to close the previous room channel.')
          );
        });
      };
    }, [restoreRoom, stopRoomChannel])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        return;
      }
      const credentials = credentialsRef.current;
      if (credentials && channelRef.current) {
        void touchRoom(credentials.roomCode).catch((error: unknown) => {
          if (
            credentialsRef.current?.roomCode !== credentials.roomCode ||
            !channelRef.current
          ) {
            return;
          }
          setConnection('disconnected');
          setErrorMessage(
            errorText(error, 'Unable to refresh your room connection.')
          );
        });
      }
    });
    return () => subscription.remove();
  }, []);

  const requestRoom = useCallback(
    async (action: () => Promise<OnlineGame>) => {
      if (connection !== 'connected') {
        setErrorMessage('Waiting for a connection to Supabase multiplayer.');
        return null;
      }

      const focusGeneration = focusGenerationRef.current;
      setIsBusy(true);
      setErrorMessage(null);
      try {
        const room = await action();
        if (focusGeneration !== focusGenerationRef.current) {
          return null;
        }
        try {
          await acceptRoom(room, focusGeneration);
        } catch (error) {
          setErrorMessage(errorText(error, 'Unable to open the room.'));
        }
        return focusGeneration === focusGenerationRef.current ? room : null;
      } catch (error) {
        setErrorMessage(errorText(error, 'Unable to open the room.'));
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [acceptRoom, connection]
  );

  const createRoom = useCallback(
    (name: string) =>
      requestRoom(() => createRoomRequest(name.trim() || 'Player')),
    [requestRoom]
  );

  const joinRoom = useCallback(
    (roomCode: string, name: string) =>
      requestRoom(() =>
        joinRoomRequest(
          roomCode.trim().toUpperCase(),
          name.trim() || 'Player'
        )
      ),
    [requestRoom]
  );

  const playMove = useCallback(
    async (index: number) => {
      const credentials = credentialsRef.current;
      const currentGame = gameRef.current;
      if (!credentials || connection !== 'connected' || isBusy) {
        return;
      }
      if (
        !currentGame ||
        currentGame.status !== 'playing' ||
        currentGame.currentPlayer !== credentials.myMark ||
        currentGame.board[index] !== null
      ) {
        return;
      }

      setIsBusy(true);
      setErrorMessage(null);
      try {
        const result = await makeMove(credentials.roomCode, index);
        void haptics.validMove();
        const channel = channelRef.current;
        updateGame(() =>
          channel
            ? applyPresence(result, readPresentUserIds(channel))
            : result
        );
      } catch (error) {
        setErrorMessage(errorText(error, 'That move was not accepted.'));
      } finally {
        setIsBusy(false);
      }
    },
    [connection, isBusy, updateGame]
  );

  const requestRematch = useCallback(async () => {
    const credentials = credentialsRef.current;
    if (!credentials || connection !== 'connected' || isBusy) {
      return;
    }

    setIsBusy(true);
    setErrorMessage(null);
    try {
      const result = await resetRoom(credentials.roomCode);
      const channel = channelRef.current;
      updateGame(() =>
        channel
          ? applyPresence(result, readPresentUserIds(channel))
          : result
      );
    } catch (error) {
      setErrorMessage(errorText(error, 'Unable to start a rematch.'));
    } finally {
      setIsBusy(false);
    }
  }, [connection, isBusy, updateGame]);

  const leaveRoom = useCallback(async () => {
    const credentials = credentialsRef.current;
    if (!credentials || connection !== 'connected' || isBusy) {
      return false;
    }

    setIsBusy(true);
    setErrorMessage(null);
    try {
      await leaveRoomRequest(credentials.roomCode);
      credentialsRef.current = null;
      updateGame(() => null);
      await stopRoomChannel();
      try {
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
      } catch (error) {
        setErrorMessage(
          `You left the room, but could not clear its saved details: ${errorText(
            error,
            'storage error'
          )}`
        );
      }
      return true;
    } catch (error) {
      setErrorMessage(errorText(error, 'Unable to leave the room.'));
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [connection, isBusy, stopRoomChannel, updateGame]);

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
