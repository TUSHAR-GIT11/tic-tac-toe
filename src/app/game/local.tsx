import { useEffect, useState } from 'react';
import {
  Animated,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { RotateCcw } from 'lucide-react-native';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';
import { BackButton } from '@/components/ui/back-button';
import { TicTacToeBoard } from '@/components/game/tic-tac-toe-board';
import { CelebrationCard } from '@/components/game/celebration-card';
import { ExitMatchConfirmationCard } from '@/components/game/exit-match-confirmation-card';
import { useWinAnimationDelay } from '@/hooks/use-win-animation-delay';
import { useGameResultHaptics } from '@/hooks/use-game-result-haptics';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { haptics } from '@/utils/haptics';
import type {
  BoardCell,
  PlayerMark,
} from '@/components/game/tic-tac-toe-board';

const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function getWinner(board: BoardCell[]): PlayerMark | null {
  for (const [first, second, third] of WINNING_LINES) {
    const mark = board[first];
    if (mark && mark === board[second] && mark === board[third]) {
      return mark;
    }
  }

  return null;
}

function createEmptyBoard(): BoardCell[] {
  return Array.from({ length: 9 }, () => null);
}

export default function LocalGameScreen() {
  const router = useRouter();
  const [board, setBoard] = useState<BoardCell[]>(createEmptyBoard);
  const [gameNumber, setGameNumber] = useState(0);
  const [currentPlayer, setCurrentPlayer] = useState<PlayerMark>('X');
  const [isExitConfirmationVisible, setIsExitConfirmationVisible] =
    useState(false);
  const [turnPulse] = useState(() => new Animated.Value(0));
  const winner = getWinner(board);
  const isDraw = !winner && board.every((cell) => cell !== null);
  useGameResultHaptics(
    isDraw ? 'draw' : winner ? 'win' : null,
    winner || isDraw ? `pass-and-play:${gameNumber}` : null
  );
  const isWinAnimationComplete = useWinAnimationDelay(
    winner,
    `${gameNumber}:${board.join('')}`
  );
  const isXActive = winner === 'X' || (!winner && !isDraw && currentPlayer === 'X');
  const isOActive = winner === 'O' || (!winner && !isDraw && currentPlayer === 'O');

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(turnPulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(turnPulse, {
          toValue: 0,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [turnPulse]);

  const handleCellPress = (index: number) => {
    if (winner || isDraw || board[index] !== null) {
      return;
    }

    const nextBoard = [...board];
    nextBoard[index] = currentPlayer;
    setBoard(nextBoard);
    void haptics.validMove();

    if (!getWinner(nextBoard) && nextBoard.some((cell) => cell === null)) {
      setCurrentPlayer(currentPlayer === 'X' ? 'O' : 'X');
    }
  };

  const resetGame = () => {
    setGameNumber((number) => number + 1);
    setBoard(createEmptyBoard());
    setCurrentPlayer('X');
  };

  const statusText = winner
    ? `${winner} wins!`
    : isDraw
      ? "It's a draw!"
      : `${currentPlayer}'s turn`;

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View className="flex-1 overflow-hidden" style={{ backgroundColor: ArcadeTheme.background }}>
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
              onPress={() => setIsExitConfirmationVisible(true)}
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

          <View className="mb-5 items-center">
            <Text className="text-[30px] font-black tracking-tight text-[#F5EBD8]">
              Pass & Play
            </Text>
            <Text className="mt-1 text-sm font-medium text-[#BBAE95]">
              Take turns on the same device
            </Text>
          </View>

          <View className="mb-4 flex-row">
            <View
              className={`mr-3 flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                isXActive
                  ? 'border-[#F6D991] bg-[#2D2922]'
                  : 'border-[#78613A] bg-[#211F1B]/90'
              }`}
            >
              <Animated.View
                className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#8F6C35] bg-[#29251C]"
                style={{
                  transform: [
                    {
                      scale: isXActive
                        ? turnPulse.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.07],
                          })
                        : 1,
                    },
                  ],
                }}
              >
                <Text className="text-2xl font-black text-[#F6D991]">X</Text>
              </Animated.View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#CFA65A]">
                  Player 1
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#F5EBD8]">
                  {winner === 'X' ? 'Winner' : currentPlayer === 'X' && !isDraw ? 'Your turn' : 'X'}
                </Text>
              </View>
            </View>
            <View
              className={`flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                isOActive
                  ? 'border-[#F6D991] bg-[#2D2922]'
                  : 'border-[#78613A] bg-[#211F1B]/90'
              }`}
            >
              <Animated.View
                className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#8F6C35] bg-[#29251C]"
                style={{
                  transform: [
                    {
                      scale: isOActive
                        ? turnPulse.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.07],
                          })
                        : 1,
                    },
                  ],
                }}
              >
                <Text className="text-2xl font-black text-[#FFEBC2]">O</Text>
              </Animated.View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#CFA65A]">
                  Player 2
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#F5EBD8]">
                  {winner === 'O' ? 'Winner' : currentPlayer === 'O' && !isDraw ? 'Your turn' : 'O'}
                </Text>
              </View>
            </View>
          </View>

          <View
            className={`mb-4 flex-row items-center rounded-2xl border px-4 py-3 ${
              winner || isDraw
                ? 'border-[#CFA65A] bg-[#29251C]'
                : 'border-[#78613A] bg-[#211F1B]/90'
            }`}
          >
            <View
              className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-[#29251C]"
            >
              <Text
                className={`text-lg font-black ${
                  winner === 'O'
                    ? 'text-[#FFEBC2]'
                    : winner === 'X'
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
                    : winner === 'X'
                      ? 'text-[#F6D991]'
                      : 'text-[#F5EBD8]'
                }`}
              >
                {statusText}
              </Text>
              <Text className="mt-0.5 text-xs font-medium text-[#BBAE95]">
                {winner || isDraw
                  ? 'Start a new round whenever you are ready.'
                  : 'Choose an empty square to place your mark.'}
              </Text>
            </View>
          </View>

          <View className="mb-4 rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3 shadow-xl shadow-black">
            <View className="rounded-[24px] border-2 border-[#CFA65A] bg-[#211F1B] p-2.5">
              <TicTacToeBoard
                board={board}
                disabled={Boolean(winner) || isDraw}
                onCellPress={handleCellPress}
                appearance="arcade"
              />
            </View>
          </View>

          {board.some((cell) => cell !== null) && (
            <Pressable
              onPress={resetGame}
              accessibilityRole="button"
              className="h-14 flex-row items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] shadow-lg shadow-black active:bg-[#B98A3F]"
            >
              <Text className="text-base font-extrabold tracking-wide text-[#17140E]">
                {winner || isDraw ? 'Play Again' : 'Reset Game'}
              </Text>
              <RotateCcw
                size={18}
                color="#17140E"
                strokeWidth={2.5}
                style={{ marginLeft: 12 }}
              />
            </Pressable>
          )}
        </View>
          </ScrollView>
        </View>
      </View>
      <CelebrationCard
        visible={(Boolean(winner) && isWinAnimationComplete) || isDraw}
        headline={isDraw ? "It's a Draw!" : winner ? `Player ${winner} wins!` : 'Match won!'}
        winnerLabel={isDraw ? 'Both players' : winner ? `Player ${winner}` : 'Player'}
        winnerMark={winner ?? 'X'}
        isDraw={isDraw}
        result={isDraw ? 'draw' : winner ? 'win' : undefined}
        resultKey={`pass-and-play:${gameNumber}`}
        message={
          isDraw
            ? 'Neither player found a winning line. Ready for another round?'
            : 'A lovely line of three. Pass the board and play again!'
        }
        primaryLabel="Play Again"
        onPrimaryPress={resetGame}
        secondaryAction={{
          label: 'Back to Home',
          onPress: () => router.push('/home'),
        }}
      />
      <ExitMatchConfirmationCard
        visible={isExitConfirmationVisible}
        onResume={() => setIsExitConfirmationVisible(false)}
        onExit={() => router.replace('/home')}
      />
    </SafeAreaView>
  );
}
