import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { BackButton } from '@/components/ui/back-button';
import { TicTacToeBoard } from '@/components/game/tic-tac-toe-board';
import { useOnlineGame } from '@/hooks/use-online-game';
import type { PlayerMark } from '@/components/game/tic-tac-toe-board';

export default function OnlineGameScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copiedRoomCode, setCopiedRoomCode] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const {
    connection,
    createRoom,
    errorMessage,
    game,
    isBusy,
    joinRoom,
    leaveRoom,
    playMove,
    requestRematch,
  } = useOnlineGame();
  const isConnected = connection === 'connected';
  const isFinished =
    game?.status === 'won' ||
    game?.status === 'draw' ||
    game?.status === 'abandoned';
  const canPlay =
    isConnected &&
    !isBusy &&
    game?.status === 'playing' &&
    game.currentPlayer === game.myMark;

  const statusText = game
    ? game.status === 'waiting'
      ? 'Waiting for an opponent'
      : game.status === 'paused'
        ? 'Opponent disconnected'
        : game.status === 'abandoned'
          ? 'Room closed'
          : game.status === 'won'
            ? game.winner === game.myMark
              ? game.endReason === 'disconnect'
                ? 'Opponent left — you win!'
                : 'You win!'
              : game.endReason === 'disconnect'
                ? 'Connection lost — opponent wins'
                : 'Opponent wins!'
            : game.status === 'draw'
              ? "It's a draw!"
              : game.currentPlayer === game.myMark
                ? 'Your turn'
                : "Opponent's turn"
    : null;

  const submitJoin = () => {
    if (roomCodeInput.trim()) {
      void joinRoom(roomCodeInput, name);
    }
  };

  const copyRoomCode = async () => {
    if (!game) {
      return;
    }

    try {
      await Clipboard.setStringAsync(game.roomCode);
      setCopiedRoomCode(game.roomCode);
      setCopyError(null);
    } catch (error) {
      setCopyError(
        error instanceof Error ? error.message : 'Unable to copy the room code.'
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F1EEFF]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-5 py-5">
          <View className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/45" />
          <View className="absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-[#DED6FF]/70" />

          <View className="mb-5 flex-row items-center justify-between">
            <BackButton
              onPress={() => router.push('/home')}
              accessibilityLabel="Go to Home"
            />
            <View className="flex-row items-center rounded-full border border-white bg-white/80 px-3 py-2 shadow-sm shadow-violet-200">
              <View
                className={`mr-2 h-2 w-2 rounded-full ${
                  isConnected ? 'bg-emerald-400' : 'bg-amber-300'
                }`}
              />
              <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-indigo-950">
                {isConnected ? 'Online' : 'Connecting'}
              </Text>
            </View>
          </View>

          <View className="mb-5 items-center">
            <View className="mb-2 h-11 w-11 items-center justify-center rounded-2xl bg-[#302080] shadow-md shadow-violet-300">
              <Text className="text-base font-black">
                <Text className="text-cyan-300">X</Text>
                <Text className="text-pink-400">O</Text>
              </Text>
            </View>
            <Text className="text-[30px] font-black tracking-tight text-slate-950">
              Online Multiplayer
            </Text>
            <Text className="mt-1 text-sm font-medium text-indigo-900/70">
              Play together, wherever you are
            </Text>
          </View>

          {errorMessage && (
            <View className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
              <Text className="text-sm leading-5 text-rose-700">
                {errorMessage}
              </Text>
            </View>
          )}

          {game ? (
            <>
              <View className="mb-4 items-center rounded-[28px] border border-white bg-white px-5 py-4 shadow-lg shadow-violet-200/70">
                <Text className="text-[10px] font-bold uppercase tracking-[2px] text-indigo-900/50">
                  Room code
                </Text>
                <Text
                  selectable
                  accessibilityLabel={`Room code ${game.roomCode}`}
                  accessibilityHint="Select and copy the code, or use the copy button"
                  className="mt-1 text-3xl font-black tracking-[6px] text-violet-800"
                >
                  {game.roomCode}
                </Text>
                <Text className="mt-1 text-xs font-medium text-indigo-900/60">
                  Share this code with your opponent
                </Text>
                <Pressable
                  onPress={() => void copyRoomCode()}
                  accessibilityRole="button"
                  accessibilityLabel="Copy room code"
                  className="mt-3 h-10 flex-row items-center justify-center rounded-full border border-violet-200 bg-violet-50 px-5 active:bg-violet-100"
                >
                  <Text className="text-sm font-bold text-violet-800">
                    {copiedRoomCode === game.roomCode ? 'Copied!' : 'Copy code'}
                  </Text>
                </Pressable>
                {copyError && (
                  <Text className="mt-2 text-center text-xs text-rose-600">
                    {copyError}
                  </Text>
                )}
              </View>

              <View className="mb-4 flex-row">
                {(['X', 'O'] as const).map((mark: PlayerMark) => {
                  const player = game.players[mark];
                  const isLocalPlayer = mark === game.myMark;
                  const isActive =
                    !isFinished &&
                    game.status === 'playing' &&
                    game.currentPlayer === mark;
                  const isConnectedPlayer = Boolean(player?.connected);
                  const isX = mark === 'X';

                  return (
                    <View
                      key={mark}
                      className={`${isX ? 'mr-3' : ''} flex-1 flex-row items-center rounded-2xl border p-3 shadow-md shadow-violet-200 ${
                        isActive
                          ? isX
                            ? 'border-cyan-200 bg-white'
                            : 'border-pink-200 bg-white'
                          : 'border-violet-100 bg-white/80'
                      }`}
                    >
                      <View
                        className={`mr-3 h-11 w-11 items-center justify-center rounded-xl ${
                          isX ? 'bg-cyan-50' : 'bg-pink-50'
                        }`}
                      >
                        <Text
                          className={`text-2xl font-black ${
                            isX ? 'text-cyan-500' : 'text-pink-500'
                          }`}
                        >
                          {mark}
                        </Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text className="text-[10px] font-bold uppercase tracking-[1.2px] text-indigo-900/50">
                          {isLocalPlayer ? 'You' : 'Opponent'}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="mt-0.5 text-xs font-semibold text-slate-800"
                        >
                          {player?.name ?? 'Waiting...'}
                        </Text>
                        <View className="mt-1 flex-row items-center">
                          <View
                            className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                              isConnectedPlayer
                                ? 'bg-emerald-500'
                                : 'bg-amber-400'
                            }`}
                          />
                          <Text className="text-[10px] font-medium text-indigo-900/60">
                            {player
                              ? isConnectedPlayer
                                ? isActive
                                  ? isLocalPlayer
                                    ? 'Your turn'
                                    : 'Their turn'
                                  : 'Connected'
                                : 'Reconnecting'
                              : 'Waiting to join'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              <View
                className={`mb-4 flex-row items-center rounded-2xl border px-4 py-3 ${
                  game.status === 'won' && game.winner === 'X'
                    ? 'border-cyan-200 bg-cyan-50'
                    : game.status === 'won' && game.winner === 'O'
                      ? 'border-pink-200 bg-pink-50'
                      : game.status === 'draw'
                        ? 'border-violet-200 bg-white'
                        : game.status === 'paused' ||
                            game.status === 'abandoned'
                          ? 'border-amber-200 bg-amber-50'
                          : game.currentPlayer === 'X'
                            ? 'border-cyan-100 bg-white/90'
                            : 'border-pink-100 bg-white/90'
                }`}
              >
                <View
                  className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${
                    game.status === 'won' && game.winner === 'O'
                      ? 'bg-pink-100'
                      : game.status === 'won' && game.winner === 'X'
                        ? 'bg-cyan-100'
                        : game.status === 'playing'
                          ? game.currentPlayer === 'X'
                            ? 'bg-cyan-100'
                            : 'bg-pink-100'
                          : 'bg-violet-100'
                  }`}
                >
                  <Text
                    className={`text-lg font-black ${
                      game.status === 'won' && game.winner === 'O'
                        ? 'text-pink-600'
                        : game.status === 'won' && game.winner === 'X'
                          ? 'text-cyan-600'
                          : game.status === 'playing'
                            ? game.currentPlayer === 'X'
                              ? 'text-cyan-600'
                              : 'text-pink-600'
                            : 'text-violet-700'
                    }`}
                  >
                    {game.status === 'draw' ? '–' : game.currentPlayer}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-base font-extrabold ${
                      game.status === 'won' && game.winner === 'O'
                        ? 'text-pink-700'
                        : game.status === 'won' && game.winner === 'X'
                          ? 'text-cyan-700'
                          : game.status === 'paused' ||
                              game.status === 'abandoned'
                            ? 'text-amber-800'
                            : game.status === 'playing' &&
                                game.currentPlayer === 'O'
                              ? 'text-pink-700'
                              : 'text-violet-800'
                    }`}
                  >
                    {statusText}
                  </Text>
                  <Text className="mt-0.5 text-xs font-medium text-indigo-950/60">
                    {game.status === 'waiting'
                      ? 'Your opponent can join with the room code above.'
                      : game.status === 'paused'
                        ? 'The board resumes when they reconnect.'
                        : game.status === 'abandoned'
                          ? 'This room is no longer active.'
                          : isFinished
                            ? 'The match is complete.'
                            : `You are ${game.myMark}.`}
                  </Text>
                </View>
              </View>

              <View className="mb-4 rounded-[30px] border border-white bg-white/80 p-3 shadow-xl shadow-violet-200/70">
                <View className="rounded-[24px] bg-[#F0EDFF] p-2.5">
                  <TicTacToeBoard
                    board={game.board}
                    disabled={!canPlay}
                    onCellPress={(index) => void playMove(index)}
                    appearance="arena"
                  />
                </View>
              </View>

              {game.status === 'waiting' && isConnected && (
                <View className="mb-4 flex-row items-center justify-center rounded-2xl border border-violet-100 bg-white/80 px-4 py-3">
                  <ActivityIndicator size="small" color="#6D28D9" />
                  <Text className="ml-2 text-sm font-semibold text-violet-800">
                    Waiting for your opponent to join
                  </Text>
                </View>
              )}

              {isFinished && game.status !== 'abandoned' && (
                <Pressable
                  onPress={() => void requestRematch()}
                  disabled={
                    isBusy ||
                    !game.players.X?.connected ||
                    !game.players.O?.connected
                  }
                  accessibilityRole="button"
                  className={`h-14 items-center justify-center rounded-full bg-violet-700 shadow-lg shadow-violet-300 ${
                    isBusy ||
                    !game.players.X?.connected ||
                    !game.players.O?.connected
                      ? 'opacity-50'
                      : 'active:bg-violet-800'
                  }`}
                >
                  <Text className="text-base font-extrabold tracking-wide text-white">
                    Play Rematch
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => void leaveRoom()}
                disabled={isBusy || !isConnected}
                accessibilityRole="button"
                className={`${
                  isFinished && game.status !== 'abandoned' ? 'mt-3' : ''
                } h-12 items-center justify-center rounded-full border border-violet-200 bg-white ${
                  isBusy || !isConnected ? 'opacity-50' : 'active:bg-violet-50'
                }`}
              >
                <Text className="text-sm font-bold text-violet-800">
                  Back to Lobby
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <View className="mb-4 rounded-[28px] border border-white bg-white p-5 shadow-lg shadow-violet-200/70">
                <Text className="mb-1 text-lg font-extrabold text-slate-950">
                  Create a room
                </Text>
                <Text className="mb-4 text-sm font-medium text-indigo-900/60">
                  Invite a friend to play a live match.
                </Text>
                <Text className="mb-2 text-xs font-bold uppercase tracking-[1.2px] text-indigo-900/60">
                  Your display name
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  maxLength={24}
                  placeholder="Player"
                  placeholderTextColor="#938BAA"
                  accessibilityLabel="Your name"
                  className="h-12 rounded-2xl border border-violet-100 bg-[#F8F6FF] px-4 text-base font-medium text-slate-900"
                  returnKeyType="done"
                />
                <Pressable
                  onPress={() => void createRoom(name)}
                  disabled={!isConnected || isBusy}
                  accessibilityRole="button"
                  className={`mt-4 h-14 flex-row items-center justify-center rounded-full bg-violet-700 shadow-lg shadow-violet-300 ${
                    !isConnected || isBusy
                      ? 'opacity-50'
                      : 'active:bg-violet-800'
                  }`}
                >
                  {isBusy && (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                      className="mr-2"
                    />
                  )}
                  <Text className="text-base font-extrabold tracking-wide text-white">
                    Create a Room
                  </Text>
                </Pressable>
              </View>

              <View className="mb-4 flex-row items-center">
                <View className="h-px flex-1 bg-violet-200" />
                <Text className="mx-3 text-[10px] font-bold uppercase tracking-[1.5px] text-indigo-900/50">
                  Or join a friend
                </Text>
                <View className="h-px flex-1 bg-violet-200" />
              </View>

              <View className="mb-4 rounded-[28px] border border-white bg-white p-5 shadow-lg shadow-violet-200/70">
                <Text className="mb-1 text-lg font-extrabold text-slate-950">
                  Join a room
                </Text>
                <Text className="mb-4 text-sm font-medium text-indigo-900/60">
                  Enter the six-character invite code.
                </Text>
                <TextInput
                  value={roomCodeInput}
                  onChangeText={(value) =>
                    setRoomCodeInput(value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  maxLength={6}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="ABC123"
                  placeholderTextColor="#938BAA"
                  accessibilityLabel="Room code"
                  className="h-14 rounded-2xl border border-violet-100 bg-[#F8F6FF] px-4 text-center text-xl font-black tracking-[6px] text-violet-800"
                />
                <Pressable
                  onPress={submitJoin}
                  disabled={
                    !isConnected || isBusy || roomCodeInput.trim().length === 0
                  }
                  accessibilityRole="button"
                  className={`mt-4 h-14 flex-row items-center justify-center rounded-full bg-violet-700 shadow-lg shadow-violet-300 ${
                    !isConnected || isBusy || roomCodeInput.trim().length === 0
                      ? 'opacity-50'
                      : 'active:bg-violet-800'
                  }`}
                >
                  {isBusy && (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                      className="mr-2"
                    />
                  )}
                  <Text className="text-base font-extrabold tracking-wide text-white">
                    Join Room
                  </Text>
                </Pressable>
              </View>
              <Text className="mt-1 text-center text-xs font-medium text-indigo-900/50">
                {isConnected
                  ? 'You are connected and ready to play.'
                  : 'Connecting to the multiplayer server...'}
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
