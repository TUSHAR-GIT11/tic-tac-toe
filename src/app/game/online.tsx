import { Fragment, useEffect, useState } from 'react';
import {
  Animated,
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Image,
  Platform,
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
  ChevronRight,
  Check,
  Copy,
  Share2,
  Sparkles,
  SquarePlus,
  UsersRound,
  Wifi,
  X as CloseIcon,
} from 'lucide-react-native';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';
import { BackButton } from '@/components/ui/back-button';
import { TicTacToeBoard } from '@/components/game/tic-tac-toe-board';
import { CelebrationCard } from '@/components/game/celebration-card';
import { ExitMatchConfirmationCard } from '@/components/game/exit-match-confirmation-card';
import { MysteryGiftUnlockCelebration } from '@/components/wallet/mystery-gift-unlock-celebration';
import { WinStreakUnlockCelebration } from '@/components/wallet/win-streak-unlock-celebration';
import { useAuth } from '@/contexts/auth-context';
import { useOnlineGame } from '@/hooks/use-online-game';
import {
  getMatchAchievementStatus,
  getMysteryGiftStatus,
  getOnlineGameRewardBreakdown,
  isWinStreakRewardAmount,
  type GameRewardBreakdown,
} from '@/services/wallet/wallet-service';
import {
  getWinningLine,
  type PlayerMark,
} from '@/components/game/tic-tac-toe-board';
import { useWinAnimationDelay } from '@/hooks/use-win-animation-delay';
import { useGameResultHaptics } from '@/hooks/use-game-result-haptics';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { useRewardUnlockSound } from '@/hooks/use-reward-unlock-sound';

type OnlineReward = {
  key: string;
  breakdown?: GameRewardBreakdown;
  error?: string;
};

function RoomLobbyArtwork() {
  return (
    <View className="relative mb-3 h-[148px] w-full items-center justify-center">
      <View
        className="absolute bottom-3 h-[2px] w-[148px] rounded-full bg-[#F6D991]"
        style={{
          shadowColor: '#F6D991',
          shadowOpacity: 0.9,
          shadowRadius: 14,
          elevation: 8,
        }}
      />
      <View
        className="absolute left-[23%] top-[32px]"
        style={{
          transform: [{ rotateZ: '-14deg' }],
          shadowColor: '#F6D991',
          shadowOpacity: 0.85,
          shadowRadius: 16,
          elevation: 12,
        }}
      >
        <View className="relative h-[82px] w-[82px]">
          <View className="absolute left-0 top-[9px] h-[82px] w-[82px] rounded-[20px] border-2 border-[#8F6426] bg-[#684713]" />
          <View className="h-[82px] w-[82px] items-center justify-center rounded-[20px] border-2 border-[#F6D991] bg-[#30230F]">
            <View className="absolute inset-[5px] rounded-[15px] border border-[#D9AF62]/60" />
            <View className="absolute left-4 right-4 top-[5px] h-[2px] rounded-full bg-[#FFF2B0]/80" />
            <Text
              className="text-[58px] font-black leading-[64px] text-[#FFD66A]"
              style={{
                textShadowColor: '#FFC94D',
                textShadowRadius: 12,
                textShadowOffset: { width: 0, height: 0 },
              }}
            >
              X
            </Text>
          </View>
        </View>
      </View>
      <View
        className="absolute left-[51%] top-[20px]"
        style={{
          transform: [{ rotateZ: '13deg' }],
          shadowColor: '#E8C06E',
          shadowOpacity: 0.75,
          shadowRadius: 16,
          elevation: 11,
        }}
      >
        <View className="relative h-[82px] w-[82px]">
          <View className="absolute left-0 top-[9px] h-[82px] w-[82px] rounded-[20px] border-2 border-[#8F6C35] bg-[#68552F]" />
          <View className="h-[82px] w-[82px] items-center justify-center rounded-[20px] border-2 border-[#FFEBC2] bg-[#332B1A]">
            <View className="absolute inset-[5px] rounded-[15px] border border-[#D9AF62]/60" />
            <View className="absolute left-4 right-4 top-[5px] h-[2px] rounded-full bg-[#FFF2B0]/80" />
            <Text
              className="text-[58px] font-black leading-[64px] text-[#FFEBC2]"
              style={{
                textShadowColor: '#F6D991',
                textShadowRadius: 12,
                textShadowOffset: { width: 0, height: 0 },
              }}
            >
              O
            </Text>
          </View>
        </View>
      </View>
      <Sparkles
        size={14}
        color="#F6D991"
        strokeWidth={2.5}
        style={{ position: 'absolute', left: '18%', top: 28 }}
      />
      <Sparkles
        size={12}
        color="#D9AF62"
        strokeWidth={2.5}
        style={{ position: 'absolute', right: '16%', top: 44 }}
      />
      <View className="absolute left-[18%] top-[78px] h-2 w-2 rotate-45 border border-[#F6D991] bg-[#CFA65A]" />
    </View>
  );
}

function LobbyArenaShowpiece() {
  const [floatValue] = useState(() => new Animated.Value(0));
  const [glowValue] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(floatValue, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(floatValue, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowValue, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(glowValue, {
          toValue: 0,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );

    floatAnimation.start();
    glowAnimation.start();
    return () => {
      floatAnimation.stop();
      glowAnimation.stop();
    };
  }, [floatValue, glowValue]);

  const boardFloat = floatValue.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -5],
  });
  const glowOpacity = glowValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.9],
  });
  const glowScale = glowValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1.08],
  });
  const marks = ['X', '', '', '', 'O', '', '', '', 'X'];

  return (
    <View className="relative mt-auto h-[190px] w-full items-center justify-center overflow-hidden">
      <Animated.View
        className="absolute bottom-[22px] h-2 w-[190px] rounded-full bg-[#CFA65A]/30"
        style={{
          opacity: glowOpacity,
          transform: [{ scaleX: glowScale }],
          shadowColor: '#F6D991',
          shadowOpacity: 0.8,
          shadowRadius: 16,
          elevation: 8,
        }}
      />
      <Animated.View
        style={{
          transform: [
            { translateY: boardFloat },
            { perspective: 650 },
            { rotateX: '52deg' },
            { rotateZ: '-15deg' },
          ],
          shadowColor: '#CFA65A',
          shadowOpacity: 0.52,
          shadowRadius: 15,
          shadowOffset: { width: 0, height: 10 },
          elevation: 12,
        }}
      >
        <View className="relative h-[136px] w-[204px]">
          <View className="absolute left-0 top-[10px] h-[132px] w-[204px] rounded-[23px] border-2 border-[#8F6426] bg-[#684713]" />
          <View className="h-[132px] w-[204px] flex-row flex-wrap items-center justify-center gap-[3px] overflow-hidden rounded-[23px] border-2 border-[#F6D991] bg-[#211F1B] p-1.5">
            {marks.map((mark, index) => (
              <View
                key={index}
                className="h-[34px] w-[59px] items-center justify-center rounded-[9px] border border-[#8F6C35]/70 bg-[#29251C]"
              >
                {mark !== '' && (
                  <Text
                    className={`text-[25px] font-black ${
                      mark === 'X' ? 'text-[#FFD66A]' : 'text-[#FFEBC2]'
                    }`}
                    style={{
                      textShadowColor:
                        mark === 'X' ? '#FFC94D' : '#F6D991',
                      textShadowRadius: 9,
                      textShadowOffset: { width: 0, height: 0 },
                    }}
                  >
                    {mark}
                  </Text>
                )}
              </View>
            ))}
          </View>
          <View className="absolute left-5 right-5 top-1 h-[2px] rounded-full bg-[#FFF2B0]/80" />
        </View>
      </Animated.View>
      <Animated.View
        className="absolute left-[16%] top-[35px]"
        style={{ opacity: glowOpacity, transform: [{ scale: glowScale }] }}
      >
        <Sparkles size={16} color="#F6D991" strokeWidth={2.2} />
      </Animated.View>
      <Animated.View
        className="absolute right-[15%] top-[48px]"
        style={{
          opacity: glowOpacity,
          transform: [{ scale: glowScale }, { rotateZ: '18deg' }],
        }}
      >
        <Sparkles size={13} color="#D9AF62" strokeWidth={2.2} />
      </Animated.View>
    </View>
  );
}

export default function OnlineGameScreen() {
  const playRewardUnlockSound = useRewardUnlockSound();
  const router = useRouter();
  const { session } = useAuth();
  const [isExitConfirmationVisible, setIsExitConfirmationVisible] =
    useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joinRoomModalVisible, setJoinRoomModalVisible] = useState(false);
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(null);
  const [roomCodeModalVisible, setRoomCodeModalVisible] = useState(false);
  const [roomCodeCopied, setRoomCodeCopied] = useState(false);
  const [roomCodeActionError, setRoomCodeActionError] = useState<string | null>(
    null
  );
  const [onlineReward, setOnlineReward] = useState<OnlineReward | null>(null);
  const [mysteryGiftUnlockedFor, setMysteryGiftUnlockedFor] =
    useState<string | null>(null);
  const [mysteryGiftStatusLoadedFor, setMysteryGiftStatusLoadedFor] =
    useState<string | null>(null);
  const [streakRewardDismissedFor, setStreakRewardDismissedFor] =
    useState<string | null>(null);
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
  const metadataUsername = session?.user.user_metadata?.username;
  const name =
    typeof metadataUsername === 'string' && metadataUsername.trim()
      ? metadataUsername.trim().slice(0, 24)
      : 'Player';
  const isConnected = connection === 'connected';
  const isRoomCodeComplete = roomCodeInput.trim().length === 6;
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
  const rewardRoomId =
    game?.status === 'won' || game?.status === 'draw' ? game.roomId : null;
  const rewardRound =
    game?.status === 'won' || game?.status === 'draw' ? game.round : null;
  const rewardKey =
    rewardRoomId !== null && rewardRound !== null
      ? `${rewardRoomId}:${rewardRound}`
      : null;
  useGameResultHaptics(
    game?.status === 'draw'
      ? 'draw'
      : game?.status === 'won'
        ? game.winner === game.myMark
          ? 'win'
          : 'loss'
        : null,
    rewardKey
  );
  const currentOnlineReward =
    onlineReward?.key === rewardKey ? onlineReward : null;
  const isMysteryGiftUnlocked =
    rewardKey !== null && mysteryGiftUnlockedFor === rewardKey;
  const isMysteryGiftStatusLoaded =
    rewardKey !== null && mysteryGiftStatusLoadedFor === rewardKey;
  const streakRewardAmount = currentOnlineReward?.breakdown?.streakReward;
  const isStreakRewardUnlocked =
    rewardKey !== null &&
    isWinStreakRewardAmount(streakRewardAmount) &&
    streakRewardDismissedFor !== rewardKey;
  const hasOnlineWinningLine =
    game?.status === 'won' && getWinningLine(game.board).length > 0;
  const onlineWinner =
    hasOnlineWinningLine && game?.status === 'won' ? game.winner : null;
  const isWinAnimationComplete = useWinAnimationDelay(
    onlineWinner,
    rewardKey ?? 'online-match'
  );
  const showOnlineWinCelebration =
    game?.status === 'won' &&
    Boolean(game.winner) &&
    (!hasOnlineWinningLine || isWinAnimationComplete);

  useEffect(() => {
    if (rewardRoomId === null || rewardRound === null || rewardKey === null) {
      return;
    }

    let isCurrent = true;
    void getOnlineGameRewardBreakdown(rewardRoomId, rewardRound)
      .then((breakdown) => {
        if (isCurrent) {
          setOnlineReward({ key: rewardKey, breakdown });
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setOnlineReward({
            key: rewardKey,
            error:
              error instanceof Error
                ? `Unable to load coins earned: ${error.message}`
                : 'Unable to load coins earned for this match.',
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [rewardKey, rewardRoomId, rewardRound]);

  useEffect(() => {
    if (rewardKey === null) {
      return;
    }

    let isCurrent = true;
    void getMysteryGiftStatus()
      .then((status) => {
        if (isCurrent) {
          if (
            status.completedMatches > 0 &&
            status.completedMatches % 10 === 0 &&
            status.availableGifts > 0
          ) {
            setMysteryGiftUnlockedFor(rewardKey);
          }
          setMysteryGiftStatusLoadedFor(rewardKey);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setMysteryGiftStatusLoadedFor(rewardKey);
          console.error('Unable to check mystery gift progress after completion.', error);
        }
      });
    void getMatchAchievementStatus()
      .then((status) => {
        if (
          status.achievements.some(
            (achievement) =>
              achievement.unlocked &&
              achievement.milestoneMatches === status.completedMatches
          )
        ) {
          playRewardUnlockSound();
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to refresh match achievements after completion.', error);
      });

    return () => {
      isCurrent = false;
    };
  }, [playRewardUnlockSound, rewardKey]);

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

  const submitJoin = async () => {
    if (isRoomCodeComplete) {
      const room = await joinRoom(roomCodeInput, name);
      if (room) {
        setRoomCodeInput('');
        setJoinRoomModalVisible(false);
      }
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
        message: `Join my XO Quest game with room code ${createdRoomCode}.`,
        title: 'Join my XO Quest room',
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
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View className="flex-1 overflow-hidden" style={{ backgroundColor: ArcadeTheme.background }}>
        <HomeThemeBackground />
        <View className="flex-1">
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
        <View
          className="relative w-full max-w-xl flex-grow self-center"
          style={{
            paddingHorizontal: game ? 20 : 12,
            paddingTop: game ? 20 : 12,
            paddingBottom: 20,
          }}
        >
          <View
            className="flex-row items-center justify-between"
            style={{ marginBottom: game ? 20 : 8 }}
          >
            <BackButton
              onPress={() =>
                game
                  ? setIsExitConfirmationVisible(true)
                  : router.replace('/home')
              }
              accessibilityLabel="Go to Home"
              compact
            />
            <View className="flex-row items-center gap-4">
              {game && (
              <View
                key="online-connection-status"
                className="flex-row items-center rounded-full border border-[#78613A] bg-[#211F1B]/90 px-3 py-2 shadow-sm shadow-black"
              >
                <View
                  className={`mr-2 h-2 w-2 rounded-full ${
                    isConnected ? 'bg-[#5A7A43]' : 'bg-[#CFA65A]'
                  }`}
                />
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#F6D991]">
                  {isConnected ? 'Online' : 'Connecting'}
                </Text>
              </View>
              )}
              <Image
                source={require('../../../assets/images/xo-icon.png')}
                className="h-10 w-10"
                style={{ transform: [{ scale: 1.8 }] }}
                resizeMode="contain"
                accessibilityLabel="XO Quest"
              />
            </View>
          </View>

          {!game && (
            <Fragment key="room-lobby-header">
              <View className="mb-1 items-center">
                <Wifi
                  size={28}
                  color={isConnected ? '#F6D991' : '#8C806A'}
                  strokeWidth={2.2}
                  style={{
                    shadowColor: '#F6D991',
                    shadowOpacity: 0.75,
                    shadowRadius: 10,
                    elevation: 5,
                  }}
                />
                <Text className="mt-1 text-[23px] font-black tracking-[-0.3px] text-[#F5EBD8]">
                  Online Match
                </Text>
                <Text className="mt-1 text-center text-[12px] font-medium text-[#D0C5B0]">
                  Play Tic Tac Toe with a friend in real time!
                </Text>
                {!isConnected && (
                  <Text
                    key="multiplayer-connecting"
                    className="mt-1 text-[9px] font-bold uppercase tracking-[1.2px] text-[#BBAE95]"
                  >
                    Connecting to multiplayer...
                  </Text>
                )}
              </View>
              <RoomLobbyArtwork />
            </Fragment>
          )}

          {errorMessage && (
            <View
              key="online-game-error"
              className="mb-4 rounded-2xl border border-[#A65B49] bg-[#291A17] px-4 py-3"
            >
              <Text className="text-sm leading-5 text-[#F0A995]">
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
                          ? 'border-[#F6D991] bg-[#2D2922]'
                          : 'border-[#78613A] bg-[#211F1B]/90'
                      }`}
                    >
                      <View
                          className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#8F6C35] bg-[#29251C]"
                      >
                        <Text
                          className={`text-2xl font-black ${
                            isX ? 'text-[#F6D991]' : 'text-[#FFEBC2]'
                          }`}
                        >
                          {mark}
                        </Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#CFA65A]">
                          {isLocalPlayer ? 'You' : 'Opponent'}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="mt-0.5 text-xs font-semibold text-[#F5EBD8]"
                        >
                          {player?.name ?? 'Waiting...'}
                        </Text>
                        <View className="mt-1 flex-row items-center">
                          <View
                            className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                              isConnectedPlayer
                                ? 'bg-[#5A7A43]'
                                : 'bg-[#CFA65A]'
                            }`}
                          />
                          <Text className="text-[10px] font-medium text-[#BBAE95]">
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

              {game.endReason !== 'disconnect' && (
                <View
                  className={`mb-4 flex-row items-center rounded-2xl border px-4 py-3 ${
                    game.status === 'won' && game.winner === 'X'
                      ? 'border-[#F6D991] bg-[#29251C]'
                      : game.status === 'won' && game.winner === 'O'
                        ? 'border-[#FFEBC2] bg-[#29251C]'
                        : game.status === 'draw'
                          ? 'border-[#78613A] bg-[#211F1B]/90'
                          : game.status === 'paused' ||
                              game.status === 'abandoned'
                            ? 'border-[#78613A] bg-[#211F1B]/90'
                            : game.currentPlayer === 'X'
                              ? 'border-[#78613A] bg-[#211F1B]/90'
                              : 'border-[#78613A] bg-[#211F1B]/90'
                  }`}
                >
                  <View
                    className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${
                      'bg-[#29251C]'
                    }`}
                  >
                    <Text
                      className={`text-lg font-black ${
                        game.currentPlayer === 'O'
                          ? 'text-[#FFEBC2]'
                          : 'text-[#F6D991]'
                      }`}
                    >
                      {game.status === 'draw' ? '–' : game.currentPlayer}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text
                      className={`text-base font-extrabold ${
                        'text-[#F5EBD8]'
                      }`}
                    >
                      {statusText}
                    </Text>
                    <Text className="mt-0.5 text-xs font-medium text-[#BBAE95]">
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
              )}

              <View className="mb-4 rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3 shadow-xl shadow-black">
                <View className="rounded-[24px] border-2 border-[#CFA65A] bg-[#211F1B] p-2.5">
                  <TicTacToeBoard
                    board={game.board}
                    disabled={!canPlay}
                    onCellPress={(index) => void playMove(index)}
                    appearance="arcade"
                  />
                </View>
              </View>

              {game.status === 'waiting' && isConnected && (
                <Pressable
                  onPress={() => openRoomCodeModal(game.roomCode)}
                  accessibilityRole="button"
                  accessibilityLabel={`Show room code ${game.roomCode}`}
                  className="mb-4 flex-row items-center justify-center rounded-2xl border border-[#78613A] bg-[#211F1B]/90 px-4 py-3 active:bg-[#2D2922]"
                >
                  <ActivityIndicator size="small" color="#F6D991" />
                  <View className="ml-2 items-center">
                    <Text className="text-sm font-semibold text-[#F5EBD8]">
                      Waiting for your opponent to join
                    </Text>
                    <Text className="mt-1 text-xs font-bold tracking-wider text-[#CFA65A]">
                      Room code {game.roomCode} · Tap to share
                    </Text>
                  </View>
                </Pressable>
              )}

              {isFinished &&
                game.status !== 'abandoned' &&
                game.endReason !== 'disconnect' && (
                <Pressable
                  onPress={() => void requestRematch()}
                  disabled={
                    isBusy ||
                    !game.players.X?.connected ||
                    !game.players.O?.connected
                  }
                  accessibilityRole="button"
                  className={`h-14 items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] shadow-lg shadow-black ${
                    isBusy ||
                    !game.players.X?.connected ||
                    !game.players.O?.connected
                      ? 'opacity-50'
                      : 'active:bg-[#B98A3F]'
                  }`}
                >
                  <Text className="text-base font-extrabold tracking-wide text-[#17140E]">
                    Play Rematch
                  </Text>
                </Pressable>
              )}
              {game.endReason !== 'disconnect' && (
                <Pressable
                  onPress={() => void leaveRoom()}
                  disabled={isBusy || !isConnected}
                  accessibilityRole="button"
                  className={`${
                    isFinished && game.status !== 'abandoned' ? 'mt-3' : ''
                  } h-12 items-center justify-center rounded-2xl border border-[#78613A] bg-[#211F1B]/90 ${
                    isBusy || !isConnected ? 'opacity-50' : 'active:bg-[#2D2922]'
                  }`}
                >
                  <Text className="text-sm font-bold text-[#F6D991]">
                    Back to Lobby
                  </Text>
                </Pressable>
              )}
            </Fragment>
          ) : (
            <Fragment key="lobby">
              <View className="mb-3">
                <Pressable
                  onPress={() => void handleCreateRoom()}
                  disabled={!isConnected || isBusy}
                  accessibilityRole="button"
                  className={`relative h-[82px] flex-row items-center overflow-hidden rounded-[28px] border-2 border-[#D9AF62]/80 bg-[#2B2924]/35 px-3.5 ${
                    !isConnected || isBusy
                      ? 'opacity-60'
                      : 'active:bg-[#2D2922]'
                  }`}
                >
                  <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#D9AF62]" />
                  <View className="mr-3.5 h-[52px] w-[52px] items-center justify-center rounded-[17px] border border-[#8F6C35] bg-[#2D2922]/40">
                    {isBusy ? (
                      <ActivityIndicator size="small" color="#F6D991" />
                    ) : (
                      <SquarePlus
                        size={29}
                        color="#FFD66A"
                        strokeWidth={2.2}
                      />
                    )}
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-[15px] font-extrabold text-[#F5EBD8]">
                      Create Room
                    </Text>
                    <Text className="mt-1 text-[11px] font-medium text-[#BBAE95]">
                      Create a new room and invite your friend with a code.
                    </Text>
                  </View>
                  <ChevronRight size={20} color="#F6D991" strokeWidth={2.5} />
                </Pressable>
              </View>

              <View className="mb-3">
                <Pressable
                  onPress={() => {
                    setRoomCodeInput('');
                    setJoinRoomModalVisible(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Open Join Room form"
                  className="relative h-[82px] flex-row items-center overflow-hidden rounded-[28px] border-2 border-[#D9AF62]/80 bg-[#2B2924]/35 px-3.5 active:bg-[#2D2922]/50"
                >
                  <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#D9AF62]" />
                  <View className="mr-3.5 h-[52px] w-[52px] items-center justify-center rounded-[17px] border border-[#8F6C35] bg-[#2D2922]/40">
                    <UsersRound
                      size={29}
                      color="#FFD66A"
                      strokeWidth={2.1}
                    />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-[15px] font-extrabold text-[#F5EBD8]">
                      Join Room
                    </Text>
                    <Text className="mt-1 text-[11px] font-medium text-[#BBAE95]">
                      Enter a room code to join your friend&apos;s match.
                    </Text>
                  </View>
                  <ChevronRight size={20} color="#F6D991" strokeWidth={2.5} />
                </Pressable>
              </View>
              <LobbyArenaShowpiece />
            </Fragment>
          )}
        </View>
          </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </View>
      <Modal
        visible={roomCodeModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setRoomCodeModalVisible(false)}
      >
        <View
          className="flex-1 items-center justify-center px-6"
          style={{ backgroundColor: 'rgba(12, 10, 7, 0.82)' }}
          accessibilityViewIsModal
        >
          <View className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3 shadow-2xl shadow-black">
            <View className="relative items-center overflow-hidden rounded-[23px] border-2 border-[#CFA65A] bg-[#211F1B] px-5 pb-5 pt-6">
              <View className="absolute -right-8 -top-9 h-24 w-24 rounded-full border-[12px] border-[#CFA65A]/20" />
              <View className="mb-3 flex-row items-center">
                <Sparkles size={16} color="#F6D991" strokeWidth={2.5} />
                <Text className="mx-2 text-[10px] font-black uppercase tracking-[2px] text-[#CFA65A]">
                  Room ready
                </Text>
                <Sparkles size={16} color="#F6D991" strokeWidth={2.5} />
              </View>
              <Text className="text-center text-[25px] font-black text-[#F5EBD8]">
                Share your room code
              </Text>
              <Text className="mt-2 text-center text-sm font-medium leading-5 text-[#BBAE95]">
                Send this code to your friend so they can join your match.
              </Text>
              <Text
                selectable
                accessibilityLabel={`Room code ${createdRoomCode ?? ''}`}
                className="mt-5 w-full rounded-2xl border border-[#8F6C35] bg-[#171817] py-4 text-center text-[30px] font-black tracking-[8px] text-[#F6D991]"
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
              className="mt-3 h-12 flex-row items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] active:bg-[#B98A3F]"
            >
              {roomCodeCopied ? (
                <Check size={18} color="#17140E" strokeWidth={3} />
              ) : (
                <Copy size={17} color="#17140E" strokeWidth={2.5} />
              )}
              <Text className="ml-2 text-sm font-extrabold tracking-wide text-[#17140E]">
                {roomCodeCopied ? 'Code Copied!' : 'Copy Room Code'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void shareRoomCode()}
              accessibilityRole="button"
              className="mt-2 h-12 flex-row items-center justify-center rounded-2xl border border-[#78613A] bg-[#29251C] active:bg-[#332B1D]"
            >
              <Share2 size={17} color="#F6D991" strokeWidth={2.5} />
              <Text className="ml-2 text-sm font-extrabold tracking-wide text-[#F6D991]">
                Share Room Code
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setRoomCodeModalVisible(false)}
              accessibilityRole="button"
              className="mt-2 h-11 items-center justify-center rounded-2xl border border-[#78613A] bg-[#211F1B] active:bg-[#2D2922]"
            >
              <Text className="text-sm font-bold text-[#BBAE95]">
                Continue to Room
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={joinRoomModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setJoinRoomModalVisible(false)}
      >
        <KeyboardAvoidingView
          className="flex-1 items-center justify-center px-6"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ backgroundColor: 'rgba(8, 7, 5, 0.84)' }}
        >
          <Pressable
            className="absolute inset-0"
            onPress={() => setJoinRoomModalVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="Close Join Room dialog"
          />
          <View className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#8F6426] bg-[#171817] p-3 shadow-2xl shadow-[#CFA65A]">
            <View className="relative items-center overflow-hidden rounded-[23px] border-2 border-[#F6D991] bg-[#211F1B] px-5 pb-5 pt-7">
              <View className="absolute -right-10 -top-10 h-32 w-32 rounded-full border-[16px] border-[#CFA65A]/10" />
              <Pressable
                onPress={() => setJoinRoomModalVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Close Join Room dialog"
                className="absolute right-3 top-3 h-9 w-9 items-center justify-center rounded-full border border-[#78613A] bg-[#171817] active:bg-[#332B1D]"
              >
                <CloseIcon size={18} color="#F6D991" strokeWidth={2.5} />
              </Pressable>
              <View className="h-[58px] w-[58px] items-center justify-center rounded-[18px] border-2 border-[#D9AF62] bg-[#30230F] shadow-lg shadow-[#CFA65A]">
                <UsersRound
                  size={30}
                  color="#FFD66A"
                  strokeWidth={2.2}
                />
              </View>
              <Text className="mt-3 text-center text-[24px] font-black text-[#F5EBD8]">
                Join Room
              </Text>
              <Text className="mt-1 text-center text-[13px] font-medium leading-5 text-[#BBAE95]">
                Enter the code your friend shared with you.
              </Text>
              <View className="mt-5 h-[56px] w-full flex-row items-center rounded-[18px] border-2 border-[#8F6C35] bg-[#15130F] px-3">
                <Text className="mr-2 text-[21px] font-black text-[#F6D991]">
                  #
                </Text>
                <TextInput
                  value={roomCodeInput}
                  onChangeText={(value) =>
                    setRoomCodeInput(
                      value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                    )
                  }
                  maxLength={6}
                  autoFocus
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="ABC123"
                  placeholderTextColor="#8C806A"
                  accessibilityLabel="Room code"
                  className="h-full min-w-0 flex-1 text-center text-[19px] font-black tracking-[5px] text-[#F6D991]"
                  returnKeyType="done"
                  onSubmitEditing={() => void submitJoin()}
                  selectionColor="#F6D991"
                />
              </View>
              {errorMessage && (
                <Text
                  accessibilityRole="alert"
                  className="mt-3 text-center text-xs font-semibold leading-4 text-[#F0A995]"
                >
                  {errorMessage}
                </Text>
              )}
              <View className="mt-4 w-full rounded-[18px] bg-[#8F6426] pb-1">
                <Pressable
                  onPress={() => void submitJoin()}
                  disabled={
                    !isConnected || isBusy || !isRoomCodeComplete
                  }
                  accessibilityRole="button"
                  className={`h-[52px] flex-row items-center justify-center rounded-[18px] border-2 border-[#FFE5A1] bg-[#D9AF62] ${
                    !isConnected || isBusy || !isRoomCodeComplete
                      ? 'opacity-50'
                      : 'active:bg-[#C99A49]'
                  }`}
                >
                  {isBusy ? (
                    <ActivityIndicator
                      size="small"
                      color="#17140E"
                      className="mr-2"
                    />
                  ) : (
                    <UsersRound
                      size={19}
                      color="#2A1D0B"
                      strokeWidth={2.7}
                    />
                  )}
                  <Text className="ml-2 text-[15px] font-black text-[#2A1D0B]">
                    Join Room
                  </Text>
                </Pressable>
              </View>
              <Pressable
                onPress={() => setJoinRoomModalVisible(false)}
                accessibilityRole="button"
                className="mt-2 h-10 items-center justify-center"
              >
                <Text className="text-[12px] font-bold text-[#BBAE95]">
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <CelebrationCard
        visible={
          (showOnlineWinCelebration || game?.status === 'draw') &&
          !isMysteryGiftUnlocked &&
          !isStreakRewardUnlocked &&
          isMysteryGiftStatusLoaded &&
          currentOnlineReward !== null
        }
        headline={game?.status === 'draw' ? "It's a Draw!" : winnerHeadline}
        winnerLabel={game?.status === 'draw' ? 'Both players' : winnerLabel}
        winnerMark={winningMark}
        isDraw={game?.status === 'draw'}
        result={
          game?.status === 'draw'
            ? 'draw'
            : game?.status === 'won'
              ? game.winner === game.myMark
                ? 'win'
                : 'loss'
              : undefined
        }
        resultKey={rewardKey}
        coinsAwarded={currentOnlineReward?.breakdown?.baseReward}
        isCoinRewardLoading={
          rewardKey !== null && currentOnlineReward === null
        }
        coinRewardError={currentOnlineReward?.error}
        message={
          game?.status === 'draw'
            ? 'Neither player found a winning line. Play a rematch?'
            : game?.endReason === 'disconnect'
              ? 'The match was decided after a player disconnected.'
              : 'Three in a row—well played!'
        }
        primaryLabel={
          game?.endReason === 'disconnect' ? 'Back to Lobby' : 'Play Rematch'
        }
        onPrimaryPress={() =>
          void (game?.endReason === 'disconnect'
            ? leaveRoom()
            : requestRematch())
        }
        primaryDisabled={
          isBusy ||
          (game?.endReason === 'disconnect'
            ? !isConnected
            : !game?.players.X?.connected || !game?.players.O?.connected)
        }
        secondaryAction={{
          label: 'Back to Home',
          onPress: () => {
            void leaveRoom().then((leftRoom) => {
              if (leftRoom) {
                router.replace('/home');
              }
            });
          },
        }}
      />
      <MysteryGiftUnlockCelebration
        visible={
          isMysteryGiftUnlocked &&
          !isStreakRewardUnlocked &&
          currentOnlineReward !== null
        }
        onClaim={() => router.replace('/rewards')}
        onDismiss={() => setMysteryGiftUnlockedFor(null)}
      />
      {isWinStreakRewardAmount(streakRewardAmount) ? (
        <WinStreakUnlockCelebration
          visible={
            isStreakRewardUnlocked &&
            isMysteryGiftStatusLoaded
          }
          rewardAmount={streakRewardAmount}
          onDismiss={() => setStreakRewardDismissedFor(rewardKey)}
        />
      ) : null}
      <ExitMatchConfirmationCard
        visible={isExitConfirmationVisible}
        onResume={() => setIsExitConfirmationVisible(false)}
        onExit={() => {
          void leaveRoom().then((leftRoom) => {
            if (leftRoom) {
              router.replace('/home');
            }
          });
        }}
      />
    </SafeAreaView>
  );
}
