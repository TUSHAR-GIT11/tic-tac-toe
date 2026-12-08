import { Fragment, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import {
  Check,
  Copy,
  Gamepad2,
  Share2,
  Sparkles,
  SquarePlus,
  UsersRound,
} from 'lucide-react-native';
import { BackButton } from '@/components/ui/back-button';
import { TicTacToeBoard } from '@/components/game/tic-tac-toe-board';
import { CelebrationCard } from '@/components/game/celebration-card';
import { useOnlineGame } from '@/hooks/use-online-game';
import type { PlayerMark } from '@/components/game/tic-tac-toe-board';

type LobbyTab = 'create' | 'join';

export default function OnlineGameScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [activeTab, setActiveTab] = useState<LobbyTab>('create');
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(null);
  const [roomCodeModalVisible, setRoomCodeModalVisible] = useState(false);
  const [roomCodeCopied, setRoomCodeCopied] = useState(false);
  const [roomCodeActionError, setRoomCodeActionError] = useState<string | null>(
    null
  );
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
  const winningMark =
    game?.status === 'won' && game.winner ? game.winner : 'X';
  const winningPlayer =
    game?.status === 'won' && game.winner
      ? game.players[game.winner]
      : null;
  const winnerLabel =
    game?.status === 'won' && game.winner === game.myMark
      ? 'You'
      : winningPlayer?.name ?? 'Opponent';
  const winnerHeadline =
    winnerLabel === 'You' ? 'You win!' : `${winnerLabel} wins!`;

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

  const openRoomCodeModal = (code: string) => {
    setCreatedRoomCode(code);
    setRoomCodeCopied(false);
    setRoomCodeActionError(null);
    setRoomCodeModalVisible(true);
  };

  const handleCreateRoom = async () => {
    const room = await createRoom(name);
    if (room) {
      openRoomCodeModal(room.roomCode);
    }
  };

  const copyRoomCode = async () => {
    if (!createdRoomCode) {
      return;
    }
    try {
      await Clipboard.setStringAsync(createdRoomCode);
      setRoomCodeCopied(true);
      setRoomCodeActionError(null);
    } catch (error) {
      setRoomCodeCopied(false);
      setRoomCodeActionError(
        error instanceof Error
          ? `Couldn't copy the room code: ${error.message}`
          : 'Could not copy the room code. Please share it manually.'
      );
    }
  };

  const shareRoomCode = async () => {
    if (!createdRoomCode) {
      return;
    }
    try {
      await Share.share({
        message: `Join my Tic Tac Toe game with room code ${createdRoomCode}.`,
        title: 'Join my Tic Tac Toe room',
      });
      setRoomCodeActionError(null);
    } catch (error) {
      setRoomCodeActionError(
        error instanceof Error
          ? `Couldn't share the room code: ${error.message}`
          : 'Could not open the share options. Please share the code manually.'
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#4A2C1C]" edges={['top', 'bottom']}>
      <ImageBackground
        source={require('../../../assets/images/login-wood-background.jpg')}
        resizeMode="cover"
        style={{ flex: 1 }}
      >
        <View
          className="flex-1"
          style={{ backgroundColor: 'rgba(37, 18, 8, 0.3)' }}
        >
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
        <View className="relative w-full max-w-xl flex-grow self-center px-5 py-5">
          <View className="absolute -right-20 -top-24 h-64 w-64 rounded-full border-[35px] border-[#C98A55]/30" />
          <View className="absolute -bottom-28 -left-20 h-64 w-64 rounded-full border-[35px] border-[#8B5030]/30" />

          <View className="mb-5 flex-row items-center justify-between">
            <BackButton
              onPress={() => router.push('/home')}
              accessibilityLabel="Go to Home"
            />
            <View className="flex-row items-center rounded-full border-2 border-[#4A2A18] bg-[#F3DEB2] px-3 py-2 shadow-sm shadow-[#2A160D]">
              <View
                className={`mr-2 h-2 w-2 rounded-full ${
                  isConnected ? 'bg-[#5A7A43]' : 'bg-[#C79A61]'
                }`}
              />
              <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#704827]">
                {isConnected ? 'Online' : 'Connecting'}
              </Text>
            </View>
          </View>

          {errorMessage && (
            <View className="mb-4 rounded-2xl border-2 border-[#B77A65] bg-[#F3D2C0] px-4 py-3">
              <Text className="text-sm leading-5 text-[#8A2F24]">
                {errorMessage}
              </Text>
            </View>
          )}

          {game ? (
            <Fragment key="active-game">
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
                      className={`${isX ? 'mr-3' : ''} flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                        isActive
                          ? isX
                            ? 'border-[#A23B27] bg-[#FFF7DF]'
                            : 'border-[#5A7A43] bg-[#FFF7DF]'
                          : 'border-[#C79A61] bg-[#F3DEB2]'
                      }`}
                    >
                      <View
                        className={`mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#C79A61] ${
                          isX ? 'bg-[#F2D7A3]' : 'bg-[#E6EBCF]'
                        }`}
                      >
                        <Text
                          className={`text-2xl font-black ${
                            isX ? 'text-[#A23B27]' : 'text-[#5A7A43]'
                          }`}
                        >
                          {mark}
                        </Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#8B6A49]">
                          {isLocalPlayer ? 'You' : 'Opponent'}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="mt-0.5 text-xs font-semibold text-[#412718]"
                        >
                          {player?.name ?? 'Waiting...'}
                        </Text>
                        <View className="mt-1 flex-row items-center">
                          <View
                            className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                              isConnectedPlayer
                                ? 'bg-[#5A7A43]'
                                : 'bg-[#C79A61]'
                            }`}
                          />
                          <Text className="text-[10px] font-medium text-[#8B6A49]">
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
                    ? 'border-[#A23B27] bg-[#F3D2C0]'
                    : game.status === 'won' && game.winner === 'O'
                      ? 'border-[#5A7A43] bg-[#E6EBCF]'
                      : game.status === 'draw'
                        ? 'border-[#C79A61] bg-[#F3DEB2]'
                        : game.status === 'paused' ||
                            game.status === 'abandoned'
                          ? 'border-[#BE7B3F] bg-[#FFF7DF]'
                          : game.currentPlayer === 'X'
                            ? 'border-[#BE7B3F] bg-[#FFF7DF]'
                            : 'border-[#77915B] bg-[#FFF7DF]'
                }`}
              >
                <View
                  className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${
                    game.status === 'won' && game.winner === 'O'
                      ? 'bg-[#E6EBCF]'
                      : game.status === 'won' && game.winner === 'X'
                        ? 'bg-[#F3D2C0]'
                        : game.status === 'playing'
                          ? game.currentPlayer === 'X'
                            ? 'bg-[#F3D2C0]'
                            : 'bg-[#E6EBCF]'
                          : 'bg-[#E5C58D]'
                  }`}
                >
                  <Text
                    className={`text-lg font-black ${
                      game.status === 'won' && game.winner === 'O'
                        ? 'text-[#5A7A43]'
                        : game.status === 'won' && game.winner === 'X'
                          ? 'text-[#A23B27]'
                          : game.status === 'playing'
                            ? game.currentPlayer === 'X'
                              ? 'text-[#A23B27]'
                              : 'text-[#5A7A43]'
                            : 'text-[#8B5030]'
                    }`}
                  >
                    {game.status === 'draw' ? '–' : game.currentPlayer}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-base font-extrabold ${
                      game.status === 'won' && game.winner === 'O'
                        ? 'text-[#486235]'
                        : game.status === 'won' && game.winner === 'X'
                          ? 'text-[#8A2F24]'
                          : game.status === 'paused' ||
                              game.status === 'abandoned'
                            ? 'text-[#8B5030]'
                            : game.status === 'playing' &&
                                game.currentPlayer === 'O'
                              ? 'text-[#486235]'
                              : 'text-[#704827]'
                    }`}
                  >
                    {statusText}
                  </Text>
                  <Text className="mt-0.5 text-xs font-medium text-[#8B6A49]">
                    {game.status === 'waiting'
                      ? 'Waiting for an opponent to join the room.'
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

              <View className="mb-4 rounded-[30px] border-[3px] border-[#4A2A18] bg-[#9B5C32] p-3 shadow-xl shadow-[#2A160D]">
                <View className="rounded-[24px] border-2 border-[#C98A55] bg-[#F3DEB2] p-2.5">
                  <TicTacToeBoard
                    board={game.board}
                    disabled={!canPlay}
                    onCellPress={(index) => void playMove(index)}
                    appearance="wood"
                  />
                </View>
              </View>

              {game.status === 'waiting' && isConnected && (
                <Pressable
                  onPress={() => openRoomCodeModal(game.roomCode)}
                  accessibilityRole="button"
                  accessibilityLabel={`Show room code ${game.roomCode}`}
                  className="mb-4 flex-row items-center justify-center rounded-2xl border-2 border-[#C79A61] bg-[#F3DEB2] px-4 py-3 active:bg-[#E5C58D]"
                >
                  <ActivityIndicator size="small" color="#5A7A43" />
                  <View className="ml-2 items-center">
                    <Text className="text-sm font-semibold text-[#704827]">
                      Waiting for your opponent to join
                    </Text>
                    <Text className="mt-1 text-xs font-bold tracking-wider text-[#8B5030]">
                      Room code {game.roomCode} · Tap to share
                    </Text>
                  </View>
                </Pressable>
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
                  className={`h-14 items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] shadow-lg shadow-[#2A160D] ${
                    isBusy ||
                    !game.players.X?.connected ||
                    !game.players.O?.connected
                      ? 'opacity-50'
                      : 'active:bg-[#71401F]'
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
                } h-12 items-center justify-center rounded-2xl border-2 border-[#C79A61] bg-[#F3DEB2] ${
                  isBusy || !isConnected ? 'opacity-50' : 'active:bg-[#E5C58D]'
                }`}
              >
                <Text className="text-sm font-bold text-[#704827]">
                  Back to Lobby
                </Text>
              </Pressable>
            </Fragment>
          ) : (
            <Fragment key="lobby">
              <View className="mb-4 flex-row rounded-full border-[3px] border-[#4A2A18] bg-[#FFF1CE] p-1.5 shadow-lg shadow-[#2A160D]">
                <Pressable
                  onPress={() => setActiveTab('create')}
                  accessibilityRole="button"
                  accessibilityLabel="Create Room tab"
                  accessibilityState={{ selected: activeTab === 'create' }}
                  className={`h-12 flex-1 flex-row items-center justify-center rounded-full ${
                    activeTab === 'create' ? 'bg-[#8B5030]' : 'bg-transparent'
                  }`}
                >
                  <SquarePlus
                    size={21}
                    color={activeTab === 'create' ? '#FFF7DF' : '#704827'}
                    strokeWidth={2.5}
                  />
                  <Text
                    className={`ml-2 text-sm font-extrabold ${
                      activeTab === 'create'
                        ? 'text-white'
                        : 'text-[#704827]'
                    }`}
                  >
                    Create Room
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setActiveTab('join')}
                  accessibilityRole="button"
                  accessibilityLabel="Join Room tab"
                  accessibilityState={{ selected: activeTab === 'join' }}
                  className={`h-12 flex-1 flex-row items-center justify-center rounded-full ${
                    activeTab === 'join' ? 'bg-[#8B5030]' : 'bg-transparent'
                  }`}
                >
                  <UsersRound
                    size={21}
                    color={activeTab === 'join' ? '#FFF7DF' : '#704827'}
                    strokeWidth={2.5}
                  />
                  <Text
                    className={`ml-2 text-sm font-extrabold ${
                      activeTab === 'join' ? 'text-white' : 'text-[#704827]'
                    }`}
                  >
                    Join Room
                  </Text>
                </Pressable>
              </View>

              <View className="mb-4 rounded-[30px] border-[3px] border-[#4A2A18] bg-[#F3DEB2] px-5 pb-6 pt-6 shadow-lg shadow-[#2A160D]">
                <View className="mb-5 items-center">
                  {activeTab === 'create' ? (
                    <View className="mb-3">
                      <Gamepad2 size={76} color="#704827" strokeWidth={1.8} />
                    </View>
                  ) : (
                    <View className="mb-3">
                      <UsersRound
                        size={68}
                        color="#704827"
                        strokeWidth={1.8}
                      />
                    </View>
                  )}
                  <Text className="text-center text-[26px] font-black text-[#412718]">
                    {activeTab === 'create' ? 'Create a Room' : 'Join a Room'}
                  </Text>
                  <Text className="mt-1 text-center text-sm font-medium text-[#8B6A49]">
                    {activeTab === 'create'
                      ? 'Invite a friend to play a live match.'
                      : "Enter a friend's invite code to join."}
                  </Text>
                </View>

                <Text className="mb-2 text-xs font-bold uppercase tracking-[1.2px] text-[#704827]">
                  Your display name
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  maxLength={24}
                  placeholder="Player"
                  placeholderTextColor="#A78A67"
                  accessibilityLabel="Your name"
                  className="h-12 rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-4 text-base font-medium text-[#412718]"
                  returnKeyType="done"
                />

                {activeTab === 'join' && (
                  <>
                    <Text className="mb-2 mt-4 text-xs font-bold uppercase tracking-[1.2px] text-[#704827]">
                      Room code
                    </Text>
                    <TextInput
                      value={roomCodeInput}
                      onChangeText={(value) =>
                        setRoomCodeInput(
                          value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                        )
                      }
                      maxLength={6}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      placeholder="ABC123"
                      placeholderTextColor="#A78A67"
                      accessibilityLabel="Room code"
                      className="h-14 rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-4 text-center text-xl font-black tracking-[6px] text-[#704827]"
                      returnKeyType="done"
                      onSubmitEditing={submitJoin}
                    />
                  </>
                )}

                <Pressable
                  onPress={() =>
                    activeTab === 'create'
                      ? void handleCreateRoom()
                      : submitJoin()
                  }
                  disabled={
                    !isConnected ||
                    isBusy ||
                    (activeTab === 'join' && roomCodeInput.trim().length === 0)
                  }
                  accessibilityRole="button"
                  className={`mt-4 h-14 flex-row items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] shadow-lg shadow-[#2A160D] ${
                    !isConnected ||
                    isBusy ||
                    (activeTab === 'join' &&
                      roomCodeInput.trim().length === 0)
                      ? 'opacity-50'
                      : 'active:bg-[#71401F]'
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
                    {activeTab === 'create' ? 'Create a Room' : 'Join Room'}
                  </Text>
                </Pressable>
              </View>

              <View className="mt-auto flex-row items-center justify-center py-3">
                <View
                  className={`mr-2 h-2.5 w-2.5 rounded-full ${
                    isConnected ? 'bg-[#78B66A]' : 'bg-[#C79A61]'
                  }`}
                />
                <Text className="text-center text-xs font-medium text-[#FFF1CE]">
                  {isConnected
                    ? 'You are connected and ready to play.'
                    : 'Connecting to multiplayer...'}
                </Text>
              </View>
            </Fragment>
          )}
        </View>
          </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </ImageBackground>
      <Modal
        visible={roomCodeModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setRoomCodeModalVisible(false)}
      >
        <View
          className="flex-1 items-center justify-center px-6"
          style={{ backgroundColor: 'rgba(37, 18, 8, 0.76)' }}
          accessibilityViewIsModal
        >
          <View className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#4A2A18] bg-[#F3DEB2] p-3 shadow-2xl shadow-[#120B07]">
            <View className="relative items-center overflow-hidden rounded-[23px] border-2 border-[#C98A55] bg-[#FFF7DF] px-5 pb-5 pt-6">
              <View className="absolute -right-8 -top-9 h-24 w-24 rounded-full border-[12px] border-[#F2D7A3]/60" />
              <View className="mb-3 flex-row items-center">
                <Sparkles size={16} color="#BE7B3F" strokeWidth={2.5} />
                <Text className="mx-2 text-[10px] font-black uppercase tracking-[2px] text-[#8B5030]">
                  Room ready
                </Text>
                <Sparkles size={16} color="#BE7B3F" strokeWidth={2.5} />
              </View>
              <Text className="text-center text-[25px] font-black text-[#412718]">
                Share your room code
              </Text>
              <Text className="mt-2 text-center text-sm font-medium leading-5 text-[#806044]">
                Send this code to your friend so they can join your match.
              </Text>
              <Text
                selectable
                accessibilityLabel={`Room code ${createdRoomCode ?? ''}`}
                className="mt-5 w-full rounded-2xl border-2 border-[#C79A61] bg-[#F3DEB2] py-4 text-center text-[30px] font-black tracking-[8px] text-[#704827]"
              >
                {createdRoomCode}
              </Text>
              {roomCodeActionError && (
                <Text
                  accessibilityRole="alert"
                  className="mt-2 text-center text-xs font-semibold text-[#8A2F24]"
                >
                  {roomCodeActionError}
                </Text>
              )}
            </View>
            <Pressable
              onPress={() => void copyRoomCode()}
              accessibilityRole="button"
              className="mt-3 h-12 flex-row items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] active:bg-[#71401F]"
            >
              {roomCodeCopied ? (
                <Check size={18} color="#FFF7DF" strokeWidth={3} />
              ) : (
                <Copy size={17} color="#FFF7DF" strokeWidth={2.5} />
              )}
              <Text className="ml-2 text-sm font-extrabold tracking-wide text-[#FFF7DF]">
                {roomCodeCopied ? 'Code Copied!' : 'Copy Room Code'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void shareRoomCode()}
              accessibilityRole="button"
              className="mt-2 h-12 flex-row items-center justify-center rounded-2xl border-2 border-[#C79A61] bg-[#F3DEB2] active:bg-[#E5C58D]"
            >
              <Share2 size={17} color="#704827" strokeWidth={2.5} />
              <Text className="ml-2 text-sm font-extrabold tracking-wide text-[#704827]">
                Share Room Code
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setRoomCodeModalVisible(false)}
              accessibilityRole="button"
              className="mt-2 h-11 items-center justify-center rounded-2xl border-2 border-[#C79A61] bg-[#F3DEB2] active:bg-[#E5C58D]"
            >
              <Text className="text-sm font-bold text-[#704827]">
                Continue to Room
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <CelebrationCard
        visible={
          (game?.status === 'won' && Boolean(game.winner)) ||
          game?.status === 'draw'
        }
        headline={game?.status === 'draw' ? "It's a Draw!" : winnerHeadline}
        winnerLabel={game?.status === 'draw' ? 'Both players' : winnerLabel}
        winnerMark={winningMark}
        isDraw={game?.status === 'draw'}
        message={
          game?.status === 'draw'
            ? 'Neither player found a winning line. Play a rematch?'
            : game?.endReason === 'disconnect'
              ? 'The match was decided after a player disconnected.'
              : 'Three in a row—well played!'
        }
        primaryLabel="Play Rematch"
        onPrimaryPress={() => void requestRematch()}
        primaryDisabled={
          isBusy ||
          !game?.players.X?.connected ||
          !game?.players.O?.connected
        }
        secondaryAction={{
          label: 'Back to Home',
          onPress: () => router.push('/home'),
        }}
      />
    </SafeAreaView>
  );
}
