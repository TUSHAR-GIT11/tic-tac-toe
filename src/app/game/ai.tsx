import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Brain,
  Coins,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react-native';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';
import { BackButton } from '@/components/ui/back-button';
import { TicTacToeBoard } from '@/components/game/tic-tac-toe-board';
import { CelebrationCard } from '@/components/game/celebration-card';
import { ExitMatchConfirmationCard } from '@/components/game/exit-match-confirmation-card';
import { MysteryGiftUnlockCelebration } from '@/components/wallet/mystery-gift-unlock-celebration';
import { WinStreakUnlockCelebration } from '@/components/wallet/win-streak-unlock-celebration';
import { useWinAnimationDelay } from '@/hooks/use-win-animation-delay';
import { useRewardUnlockSound } from '@/hooks/use-reward-unlock-sound';
import { useGameResultHaptics } from '@/hooks/use-game-result-haptics';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { haptics, type GameResultFeedback } from '@/utils/haptics';
import type {
  BoardCell,
  PlayerMark,
} from '@/components/game/tic-tac-toe-board';
import {
  getWinner,
  type AiDifficulty,
} from '@/components/game/minimax';
import {
  makeAiGameMove,
  resolveAiSecondChance,
  startAiGame,
} from '@/services/game/game-service';
import {
  getAiGameRewardBreakdown,
  getMatchAchievementStatus,
  getMysteryGiftStatus,
  isWinStreakRewardAmount,
  type GameRewardBreakdown,
} from '@/services/wallet/wallet-service';

type AiGameRewardDetails = {
  gameId: string;
  breakdown: GameRewardBreakdown | null;
  error: string | null;
};

const AI_DIFFICULTIES: {
  label: string;
  value: AiDifficulty;
  description: string;
  icon: typeof Sparkles;
}[] = [
  {
    label: 'Easy',
    value: 'easy',
    description: 'Relaxed play, perfect for a warm-up.',
    icon: Sparkles,
  },
  {
    label: 'Medium',
    value: 'medium',
    description: 'Thinks ahead and blocks obvious wins.',
    icon: Brain,
  },
  {
    label: 'Hard',
    value: 'hard',
    description: 'The toughest challenge. Every move counts.',
    icon: Shield,
  },
];

function createEmptyBoard(): BoardCell[] {
  return Array.from({ length: 9 }, () => null);
}

function createRequestId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const randomValue = Math.floor(Math.random() * 16);
    const value = character === 'x' ? randomValue : (randomValue & 0x3) | 0x8;
    return value.toString(16);
  });
}

export default function AiGameScreen() {
  const playRewardUnlockSound = useRewardUnlockSound();
  const router = useRouter();
  const [isExitConfirmationVisible, setIsExitConfirmationVisible] =
    useState(false);
  const [board, setBoard] = useState<BoardCell[]>(createEmptyBoard);
  const [gameNumber, setGameNumber] = useState(0);
  const [currentPlayer, setCurrentPlayer] = useState<PlayerMark>('X');
  const [difficulty, setDifficulty] = useState<AiDifficulty>('medium');
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isStartingGame, setIsStartingGame] = useState(false);
  const [isSubmittingMove, setIsSubmittingMove] = useState(false);
  const [gameErrorMessage, setGameErrorMessage] = useState<string | null>(null);
  const [retryMove, setRetryMove] = useState<number | null>(null);
  const [coinsAwarded, setCoinsAwarded] = useState(0);
  const [completedGameId, setCompletedGameId] = useState<string | null>(null);
  const [confirmedResult, setConfirmedResult] = useState<{
    gameId: string;
    result: GameResultFeedback;
  } | null>(null);
  const [gameRewardDetails, setGameRewardDetails] =
    useState<AiGameRewardDetails | null>(null);
  const [mysteryGiftUnlockedFor, setMysteryGiftUnlockedFor] = useState<
    string | null
  >(null);
  const [mysteryGiftStatusLoadedFor, setMysteryGiftStatusLoadedFor] = useState<
    string | null
  >(null);
  const [streakRewardDismissedFor, setStreakRewardDismissedFor] = useState<
    string | null
  >(null);
  const [secondChancePending, setSecondChancePending] = useState(false);
  const [secondChanceMessage, setSecondChanceMessage] = useState<string | null>(
    null
  );
  const requestId = useRef<string | null>(null);
  const secondChanceActionId = useRef<string | null>(null);
  const gameGeneration = useRef(0);
  const winner = getWinner(board);
  const isDraw = !winner && board.every((cell) => cell !== null);
  useGameResultHaptics(
    confirmedResult?.result ?? null,
    confirmedResult?.gameId ?? null
  );
  const completedMatchKey =
    completedGameId !== null ? `${gameNumber}:${completedGameId}` : null;
  const isMysteryGiftUnlocked =
    completedMatchKey !== null && mysteryGiftUnlockedFor === completedMatchKey;
  const isMysteryGiftStatusLoaded =
    completedMatchKey !== null && mysteryGiftStatusLoadedFor === completedMatchKey;
  const currentGameRewardDetails =
    gameRewardDetails?.gameId === completedGameId ? gameRewardDetails : null;
  const streakRewardAmount =
    currentGameRewardDetails?.breakdown?.streakReward;
  const isStreakRewardUnlocked =
    completedGameId !== null &&
    isWinStreakRewardAmount(streakRewardAmount) &&
    streakRewardDismissedFor !== completedGameId;
  const isWinAnimationComplete = useWinAnimationDelay(
    secondChancePending ? null : winner,
    `${gameNumber}:${completedGameId ?? ''}`
  );
  const isAiThinking =
    (currentPlayer === 'O' || isSubmittingMove) && !winner && !isDraw;

  useEffect(() => {
    if (!completedGameId || (!winner && !isDraw) || secondChancePending) {
      return;
    }

    let isCurrent = true;
    const matchKey = `${gameNumber}:${completedGameId}`;
    void getMysteryGiftStatus()
      .then((status) => {
        if (isCurrent) {
          if (
            status.completedMatches > 0 &&
            status.completedMatches % 10 === 0 &&
            status.availableGifts > 0
          ) {
            setMysteryGiftUnlockedFor(matchKey);
          }
          setMysteryGiftStatusLoadedFor(matchKey);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setMysteryGiftStatusLoadedFor(matchKey);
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
  }, [completedGameId, gameNumber, isDraw, playRewardUnlockSound, secondChancePending, winner]);

  useEffect(() => {
    if (!completedGameId || (!winner && !isDraw) || secondChancePending) {
      return;
    }

    let isCurrent = true;
    void getAiGameRewardBreakdown(completedGameId)
      .then((breakdown) => {
        if (isCurrent) {
          setGameRewardDetails({
            gameId: completedGameId,
            breakdown,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          const message =
            error instanceof Error
              ? `Unable to load streak bonus details: ${error.message}`
              : 'Unable to load streak bonus details for this match.';
          setGameRewardDetails({
            gameId: completedGameId,
            breakdown: null,
            error: message,
          });
          console.error('Unable to load AI match reward details.', error);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [completedGameId, isDraw, secondChancePending, winner]);

  const startNewGame = async (showGame: boolean) => {
    if (isStartingGame || isSubmittingMove) {
      return;
    }

    const generation = ++gameGeneration.current;
    setGameNumber((number) => number + 1);
    const newRequestId = createRequestId();
    requestId.current = newRequestId;
    setIsStartingGame(true);
    setGameErrorMessage(null);
    setRetryMove(null);
    setCoinsAwarded(0);
    setCompletedGameId(null);
    setConfirmedResult(null);
    setGameRewardDetails(null);
    setMysteryGiftUnlockedFor(null);
    setMysteryGiftStatusLoadedFor(null);
    setStreakRewardDismissedFor(null);
    setSecondChancePending(false);
    setSecondChanceMessage(null);
    secondChanceActionId.current = null;
    setBoard(createEmptyBoard());
    setCurrentPlayer('X');

    try {
      const state = await startAiGame(difficulty, newRequestId);
      if (generation !== gameGeneration.current) {
        return;
      }
      setBoard(state.board);
      setCurrentPlayer(state.currentPlayer);
      setCoinsAwarded(state.coinsAwarded);
      setCompletedGameId(state.gameId);
      setIsGameStarted(showGame);
    } catch (error) {
      if (generation === gameGeneration.current) {
        setGameErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to start a new game. Please try again.'
        );
      }
    } finally {
      if (generation === gameGeneration.current) {
        setIsStartingGame(false);
      }
    }
  };

  const handleHumanMove = async (index: number, isRetry = false) => {
    if (
      isStartingGame ||
      isSubmittingMove ||
      (!isRetry &&
        (currentPlayer !== 'X' ||
          winner ||
          isDraw ||
          board[index] !== null ||
          gameErrorMessage))
    ) {
      return;
    }

    const activeRequestId = requestId.current;
    if (!activeRequestId) {
      setGameErrorMessage('Start a new game before choosing a square.');
      return;
    }

    const generation = gameGeneration.current;
    const boardBeforeMove = board;
    const submittedAt = Date.now();
    const boardWithHumanMove = board.slice();
    boardWithHumanMove[index] = 'X';
    setIsSubmittingMove(true);
    setGameErrorMessage(null);
    setRetryMove(index);
    setBoard(boardWithHumanMove);
    setCurrentPlayer('O');

    try {
      const state = await makeAiGameMove(activeRequestId, index);
      if (generation !== gameGeneration.current) {
        return;
      }
      void haptics.validMove();

      const aiResponded = state.board.some(
        (cell, cellIndex) =>
          cell === 'O' && boardBeforeMove[cellIndex] === null
      );
      const minimumTurnDuration = 1500;
      const remainingTurnDuration =
        minimumTurnDuration - (Date.now() - submittedAt);
      if (aiResponded && remainingTurnDuration > 0) {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, remainingTurnDuration);
        });
        if (generation !== gameGeneration.current) {
          return;
        }
      }

      setBoard(state.board);
      setCurrentPlayer(state.currentPlayer);
      setCoinsAwarded(state.coinsAwarded);
      setCompletedGameId(state.gameId);
      setSecondChancePending(state.awaitingSecondChance);
      const finalWinner = getWinner(state.board);
      if (
        state.gameId &&
        !state.awaitingSecondChance &&
        (finalWinner || state.board.every(Boolean))
      ) {
        setConfirmedResult({
          gameId: state.gameId,
          result: finalWinner === 'X' ? 'win' : finalWinner === 'O' ? 'loss' : 'draw',
        });
      }
      setSecondChanceMessage(null);
      setRetryMove(null);
    } catch (error) {
      if (generation === gameGeneration.current) {
        setBoard(boardBeforeMove);
        setCurrentPlayer('X');
        setGameErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to submit your move. Please try again.'
        );
      }
    } finally {
      if (generation === gameGeneration.current) {
        setIsSubmittingMove(false);
      }
    }
  };

  const handleSecondChance = async (accept: boolean) => {
    if (isSubmittingMove) {
      return;
    }

    const activeRequestId = requestId.current;
    if (!activeRequestId) {
      setSecondChanceMessage('Start a new game before using Second Chance.');
      return;
    }

    const actionId = secondChanceActionId.current ?? createRequestId();
    secondChanceActionId.current = actionId;
    setIsSubmittingMove(true);
    setSecondChanceMessage(null);

    try {
      const result = await resolveAiSecondChance(
        activeRequestId,
        actionId,
        accept
      );
      if (result.outcome === 'insufficient_coins') {
        secondChanceActionId.current = null;
        setSecondChanceMessage(
          `You need ${result.requiredCoins} coins for Second Chance. Your balance is ${result.balance}.`
        );
        return;
      }

      setBoard(result.state.board);
      setCurrentPlayer(result.state.currentPlayer);
      setCoinsAwarded(result.state.coinsAwarded);
      setCompletedGameId(result.state.gameId);
      setSecondChancePending(false);
      const finalWinner = getWinner(result.state.board);
      if (
        result.state.gameId &&
        (finalWinner || result.state.board.every(Boolean))
      ) {
        setConfirmedResult({
          gameId: result.state.gameId,
          result: finalWinner === 'X' ? 'win' : finalWinner === 'O' ? 'loss' : 'draw',
        });
      }
      setSecondChanceMessage(null);
      setRetryMove(null);
      secondChanceActionId.current = null;
    } catch (error) {
      setSecondChanceMessage(
        error instanceof Error
          ? error.message
          : 'Unable to apply your choice. Please try again.'
      );
    } finally {
      setIsSubmittingMove(false);
    }
  };

  const statusText = winner
    ? winner === 'X'
      ? 'You win!'
      : 'AI wins!'
    : isDraw
      ? "It's a draw!"
      : isAiThinking
        ? 'AI is thinking...'
        : 'Your turn';

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View
        className="flex-1 overflow-hidden"
        style={{ backgroundColor: ArcadeTheme.background }}
      >
        <HomeThemeBackground />
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
          >
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-5 py-5">
          <View className="mb-5 flex-row items-center justify-between">
            <BackButton
              onPress={() =>
                isGameStarted
                  ? setIsExitConfirmationVisible(true)
                  : router.replace('/home')
              }
              accessibilityLabel="Go to Home"
              compact
            />
            <View className="h-10 w-10 items-center justify-center rounded-xl border-2 border-[#78613A] bg-[#211F1B] shadow-md shadow-black">
              <Text className="text-sm font-black">
                <Text className="text-[#F6D991]">X</Text>
                <Text className="text-[#FFEBC2]">O</Text>
              </Text>
            </View>
          </View>

          {!isGameStarted ? (
            <View className="flex-1 justify-center pb-8">
              <View className="mb-7 items-center">
                <View className="mb-4 h-[76px] w-[76px] items-center justify-center rounded-[26px] border-2 border-[#CFA65A] bg-[#211F1B] shadow-lg shadow-black">
                  <View className="h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#8F6C35] bg-[#29251C]">
                    <View className="flex-row">
                      <View className="mr-2 h-2 w-2 rounded-full bg-[#F6D991]" />
                      <View className="h-2 w-2 rounded-full bg-[#F6D991]" />
                    </View>
                    <View className="mt-1.5 h-1 w-5 rounded-full bg-[#CFA65A]" />
                  </View>
                </View>
                <Text className="text-center text-[30px] font-black tracking-tight text-[#F5EBD8]">
                  Choose your challenge
                </Text>
                <Text className="mt-2 text-center text-sm font-medium text-[#BBAE95]">
                  Pick a level before you face the AI
                </Text>
              </View>

              <View className="mb-5">
                {AI_DIFFICULTIES.map(
                  ({ description, icon: DifficultyIcon, label, value }) => {
                    const isSelected = difficulty === value;

                    return (
                      <Pressable
                        key={value}
                        onPress={() => setDifficulty(value)}
                        accessibilityRole="button"
                        accessibilityLabel={`${label} difficulty. ${description}`}
                        accessibilityState={{ selected: isSelected }}
                        className={`mb-3 flex-row items-center rounded-[22px] border-2 px-4 py-4 ${
                          isSelected
                            ? 'border-[#F6D991] bg-[#40341E]'
                            : 'border-[#78613A] bg-[#211F1B]/90'
                        }`}
                      >
                        <View
                          className={`mr-4 h-12 w-12 items-center justify-center rounded-2xl ${
                            isSelected ? 'bg-[#46391F]' : 'bg-[#2D2922]'
                          }`}
                        >
                          <DifficultyIcon
                            size={23}
                            color="#F6D991"
                            strokeWidth={2.5}
                          />
                        </View>
                        <View className="flex-1">
                          <Text className="text-base font-extrabold text-[#F5EBD8]">
                            {label}
                          </Text>
                          <Text className="mt-1 text-xs font-medium leading-4 text-[#BBAE95]">
                            {description}
                          </Text>
                        </View>
                        <View
                          className={`ml-3 h-6 w-6 items-center justify-center rounded-full border-2 ${
                            isSelected
                              ? 'border-[#F6D991] bg-[#CFA65A]'
                              : 'border-[#8F6C35]'
                          }`}
                        >
                          {isSelected && (
                            <View className="h-2 w-2 rounded-full bg-[#17140E]" />
                          )}
                        </View>
                      </Pressable>
                    );
                  }
                )}
              </View>

              <Pressable
                onPress={() => void startNewGame(true)}
                disabled={isStartingGame}
                accessibilityRole="button"
                className="h-14 flex-row items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] shadow-lg shadow-black active:bg-[#B98A3F] disabled:opacity-70"
              >
                <Text className="text-base font-extrabold tracking-wide text-[#17140E]">
                  {isStartingGame ? 'Starting game...' : 'Start Game'}
                </Text>
                {isStartingGame ? (
                  <ActivityIndicator
                    size="small"
                    color="#17140E"
                    style={{ marginLeft: 10 }}
                  />
                ) : (
                  <ArrowRight
                    size={19}
                    color="#17140E"
                    strokeWidth={2.5}
                    style={{ marginLeft: 10 }}
                  />
                )}
              </Pressable>
              {gameErrorMessage && (
                <Text className="mt-3 text-center text-xs font-semibold text-[#F3D2C0]">
                  {gameErrorMessage}
                </Text>
              )}
            </View>
          ) : (
            <>
              <View className="mb-5 items-center">
                <Text className="text-[30px] font-black tracking-tight text-[#F5EBD8]">
                  Play vs AI
                </Text>
                <Text className="mt-1 text-sm font-medium text-[#BBAE95]">
                  {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}{' '}
                  difficulty
                </Text>
              </View>

          <View className="mb-4 flex-row">
            <View
              className={`mr-3 flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                winner === 'X' || (!winner && !isDraw && currentPlayer === 'X')
                  ? 'border-[#F6D991] bg-[#2D2922]'
                  : 'border-[#78613A] bg-[#211F1B]/90'
              }`}
            >
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#8F6C35] bg-[#29251C]">
                <Text className="text-2xl font-black text-[#F6D991]">X</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#CFA65A]">
                  You
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#F5EBD8]">
                  {winner === 'X'
                    ? 'Winner'
                    : currentPlayer === 'X' && !isDraw
                      ? 'Your turn'
                      : 'Player'}
                </Text>
              </View>
            </View>
            <View
              className={`flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                winner === 'O' || isAiThinking
                  ? 'border-[#F6D991] bg-[#2D2922]'
                  : 'border-[#78613A] bg-[#211F1B]/90'
              }`}
            >
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#8F6C35] bg-[#29251C]">
                <Text className="text-2xl font-black text-[#FFEBC2]">O</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#CFA65A]">
                  Opponent
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#F5EBD8]">
                  {winner === 'O' ? 'Winner' : isAiThinking ? 'Thinking' : 'AI'}
                </Text>
              </View>
            </View>
          </View>

          <View
            className={`mb-4 flex-row items-center rounded-2xl border px-4 py-3 ${
              winner === 'X'
                ? 'border-[#F6D991] bg-[#29251C]'
                : winner === 'O'
                  ? 'border-[#FFEBC2] bg-[#29251C]'
                  : isDraw
                    ? 'border-[#78613A] bg-[#211F1B]/90'
                    : 'border-[#78613A] bg-[#211F1B]/90'
            }`}
          >
            {isAiThinking && (
              <ActivityIndicator
                size="small"
                color="#F6D991"
                className="mr-3"
              />
            )}
            <View
              className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-[#29251C]"
            >
              <Text
                className={`text-lg font-black ${
                  winner === 'O'
                    ? 'text-[#FFEBC2]'
                    : winner === 'X' || isAiThinking
                      ? 'text-[#F6D991]'
                      : 'text-[#CFA65A]'
                }`}
              >
                {winner ?? (isDraw ? '–' : currentPlayer)}
              </Text>
            </View>
            <View className="flex-1">
              <Text
                className={`text-base font-extrabold ${
                  winner === 'O'
                    ? 'text-[#FFEBC2]'
                    : winner === 'X' || isAiThinking
                      ? 'text-[#F6D991]'
                      : 'text-[#F5EBD8]'
                }`}
              >
                {statusText}
              </Text>
              <Text
                className={`mt-0.5 text-xs font-medium ${
                  gameErrorMessage ? 'text-[#F0A995]' : 'text-[#BBAE95]'
                }`}
              >
                {gameErrorMessage ??
                  (winner || isDraw
                    ? completedGameId
                      ? `Saved to history${coinsAwarded > 0 ? ` · +${coinsAwarded} coins` : ''}.`
                      : 'Game complete.'
                    : isAiThinking
                      ? 'Calculating the best move'
                      : 'Choose an empty square to play.')}
              </Text>
              {gameErrorMessage && retryMove !== null && (
                <Pressable
                  onPress={() => void handleHumanMove(retryMove, true)}
                  accessibilityRole="button"
                  className="mt-2 self-start rounded-full border border-[#CFA65A] px-3 py-1"
                >
                  <Text className="text-xs font-bold text-[#F6D991]">
                    Retry move
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          <View className="mb-4 rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3 shadow-xl shadow-black">
            <View className="rounded-[24px] border-2 border-[#CFA65A] bg-[#211F1B] p-2.5">
              <TicTacToeBoard
                board={board}
                disabled={
                  currentPlayer !== 'X' ||
                  Boolean(winner) ||
                  isDraw ||
                  isStartingGame ||
                  isSubmittingMove ||
                  Boolean(gameErrorMessage)
                }
                onCellPress={handleHumanMove}
                appearance="arcade"
              />
            </View>
          </View>

          {board.some((cell) => cell !== null) && (
            <Pressable
              onPress={() => void startNewGame(true)}
              disabled={isStartingGame || isSubmittingMove}
              accessibilityRole="button"
              className="h-14 flex-row items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] shadow-lg shadow-black active:bg-[#B98A3F] disabled:opacity-70"
            >
              <Text className="text-base font-extrabold tracking-wide text-[#17140E]">
                {isStartingGame
                  ? 'Starting game...'
                  : winner || isDraw
                    ? 'Play Again'
                    : 'Reset Game'}
              </Text>
              <RotateCcw
                size={18}
                color="#17140E"
                strokeWidth={2.5}
                style={{ marginLeft: 12 }}
              />
            </Pressable>
          )}
            </>
          )}
        </View>
          </ScrollView>
        </View>
      </View>
      <Modal
        visible={secondChancePending}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!isSubmittingMove) {
            void handleSecondChance(false);
          }
        }}
      >
        <View
          className="flex-1 items-center justify-center px-6"
          style={{ backgroundColor: 'rgba(12, 10, 7, 0.82)' }}
          accessibilityViewIsModal
        >
          <View className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3">
            <View className="items-center rounded-[23px] border-2 border-[#CFA65A] bg-[#211F1B] px-5 pb-5 pt-6">
              <View className="mb-3 h-14 w-14 items-center justify-center rounded-full border-2 border-[#CFA65A] bg-[#29251C]">
                <RotateCcw size={26} color="#F6D991" strokeWidth={2.5} />
              </View>
              <Text
                accessibilityRole="header"
                className="text-center text-[25px] font-black text-[#F5EBD8]"
              >
                Second Chance?
              </Text>
              <Text className="mt-2 text-center text-sm font-medium leading-5 text-[#BBAE95]">
                Spend 20 coins to undo your last move and the AI&apos;s winning
                move. You can use this once per game.
              </Text>
              {secondChanceMessage && (
                <Text
                  accessibilityRole="alert"
                  className="mt-3 text-center text-sm font-bold text-[#F0A995]"
                >
                  {secondChanceMessage}
                </Text>
              )}
            </View>
            <Pressable
              onPress={() => void handleSecondChance(true)}
              disabled={isSubmittingMove}
              accessibilityRole="button"
              className="mt-3 h-12 flex-row items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] disabled:opacity-50"
            >
              {isSubmittingMove ? (
                <ActivityIndicator size="small" color="#17140E" />
              ) : (
                <Coins size={18} color="#17140E" strokeWidth={2.5} />
              )}
              <Text className="ml-2 text-sm font-extrabold tracking-wide text-[#17140E]">
                Use Second Chance · 20 coins
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleSecondChance(false)}
              disabled={isSubmittingMove}
              accessibilityRole="button"
              className="mt-2 h-11 items-center justify-center rounded-2xl border-2 border-[#78613A] bg-[#29251C] disabled:opacity-50"
            >
              <Text className="text-sm font-bold text-[#F6D991]">
                No thanks
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <CelebrationCard
        visible={
          ((Boolean(winner) && isWinAnimationComplete) || isDraw) &&
          !isMysteryGiftUnlocked &&
          !isStreakRewardUnlocked &&
          isMysteryGiftStatusLoaded &&
          currentGameRewardDetails !== null &&
          !secondChancePending
        }
        headline={isDraw ? "It's a Draw!" : winner === 'X' ? 'You win!' : 'AI wins!'}
        winnerLabel={isDraw ? 'Both players' : winner === 'X' ? 'You' : 'AI'}
        winnerMark={winner ?? 'X'}
        isDraw={isDraw}
        result={isDraw ? 'draw' : winner ? (winner === 'X' ? 'win' : 'loss') : undefined}
        resultKey={completedGameId}
        coinsAwarded={
          currentGameRewardDetails?.breakdown?.baseReward ?? coinsAwarded
        }
        isCoinRewardLoading={
          coinsAwarded > 0 && currentGameRewardDetails === null
        }
        coinRewardError={currentGameRewardDetails?.error}
        message={
          isDraw
            ? 'Neither side found a winning line. Want to try again?'
            : winner === 'X'
              ? 'Three in a row—beautifully played!'
              : 'The AI found a winning line. Ready for another round?'
        }
        primaryLabel="Play Again"
        onPrimaryPress={() => void startNewGame(true)}
        secondaryAction={{
          label: 'Back to Home',
          onPress: () => router.push('/home'),
        }}
      />
      <MysteryGiftUnlockCelebration
        visible={
          isMysteryGiftUnlocked &&
          !isStreakRewardUnlocked &&
          currentGameRewardDetails !== null &&
          !secondChancePending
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
          onDismiss={() => setStreakRewardDismissedFor(completedGameId)}
        />
      ) : null}
      <ExitMatchConfirmationCard
        visible={isExitConfirmationVisible}
        onResume={() => setIsExitConfirmationVisible(false)}
        onExit={() => router.replace('/home')}
      />
    </SafeAreaView>
  );
}
