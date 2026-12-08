import { useEffect, useState } from 'react';
import {
  Animated,
  ImageBackground,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { RotateCcw } from 'lucide-react-native';
import { BackButton } from '@/components/ui/back-button';
import { TicTacToeBoard } from '@/components/game/tic-tac-toe-board';
import { CelebrationCard } from '@/components/game/celebration-card';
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
  const [currentPlayer, setCurrentPlayer] = useState<PlayerMark>('X');
  const [turnPulse] = useState(() => new Animated.Value(0));
  const winner = getWinner(board);
  const isDraw = !winner && board.every((cell) => cell !== null);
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

    if (!getWinner(nextBoard) && nextBoard.some((cell) => cell === null)) {
      setCurrentPlayer(currentPlayer === 'X' ? 'O' : 'X');
    }
  };

  const resetGame = () => {
    setBoard(createEmptyBoard());
    setCurrentPlayer('X');
  };

  const statusText = winner
    ? `${winner} wins!`
    : isDraw
      ? "It's a draw!"
      : `${currentPlayer}'s turn`;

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
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
          >
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-5 py-5">
          <View className="absolute -right-20 -top-24 h-64 w-64 rounded-full border-[35px] border-[#C98A55]/30" />
          <View className="absolute -bottom-28 -left-20 h-64 w-64 rounded-full border-[35px] border-[#8B5030]/30" />

          <View className="mb-5 flex-row items-center justify-between">
            <BackButton
              onPress={() => router.push('/home')}
              accessibilityLabel="Go to Home"
            />
            <View className="h-10 w-10 items-center justify-center rounded-xl border-2 border-[#4A2A18] bg-[#F3DEB2] shadow-md shadow-[#2A160D]">
              <Text className="text-sm font-black">
                <Text className="text-[#A23B27]">X</Text>
                <Text className="text-[#5A7A43]">O</Text>
              </Text>
            </View>
          </View>

          <View className="mb-5 items-center">
            <Text className="text-[30px] font-black tracking-tight text-[#FFF1CE]">
              Pass & Play
            </Text>
            <Text className="mt-1 text-sm font-medium text-[#DEC49A]">
              Take turns on the same device
            </Text>
          </View>

          <View className="mb-4 flex-row">
            <View
              className={`mr-3 flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                isXActive
                  ? 'border-[#A23B27] bg-[#FFF7DF]'
                  : 'border-[#C79A61] bg-[#F3DEB2]'
              }`}
            >
              <Animated.View
                className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#C79A61] bg-[#F2D7A3]"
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
                <Text className="text-2xl font-black text-[#A23B27]">X</Text>
              </Animated.View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#8B6A49]">
                  Player 1
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#412718]">
                  {winner === 'X' ? 'Winner' : currentPlayer === 'X' && !isDraw ? 'Your turn' : 'X'}
                </Text>
              </View>
            </View>
            <View
              className={`flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                isOActive
                  ? 'border-[#5A7A43] bg-[#FFF7DF]'
                  : 'border-[#C79A61] bg-[#F3DEB2]'
              }`}
            >
              <Animated.View
                className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#C79A61] bg-[#E6EBCF]"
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
                <Text className="text-2xl font-black text-[#5A7A43]">O</Text>
              </Animated.View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#8B6A49]">
                  Player 2
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#412718]">
                  {winner === 'O' ? 'Winner' : currentPlayer === 'O' && !isDraw ? 'Your turn' : 'O'}
                </Text>
              </View>
            </View>
          </View>

          <View
            className={`mb-4 flex-row items-center rounded-2xl border px-4 py-3 ${
              winner === 'X'
                ? 'border-[#A23B27] bg-[#F3D2C0]'
                : winner === 'O'
                  ? 'border-[#5A7A43] bg-[#E6EBCF]'
                  : isDraw
                    ? 'border-[#C79A61] bg-[#F3DEB2]'
                    : currentPlayer === 'X'
                      ? 'border-[#BE7B3F] bg-[#FFF7DF]'
                      : 'border-[#77915B] bg-[#FFF7DF]'
            }`}
          >
            <View
              className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${
                winner === 'O' || (!winner && !isDraw && currentPlayer === 'O')
                  ? 'bg-[#E6EBCF]'
                  : winner === 'X' || (!winner && !isDraw && currentPlayer === 'X')
                    ? 'bg-[#F3D2C0]'
                    : 'bg-[#E5C58D]'
              }`}
            >
              <Text
                className={`text-lg font-black ${
                  winner === 'O' || (!winner && !isDraw && currentPlayer === 'O')
                    ? 'text-[#5A7A43]'
                    : winner === 'X' || (!winner && !isDraw && currentPlayer === 'X')
                      ? 'text-[#A23B27]'
                      : 'text-[#8B5030]'
                }`}
              >
                {winner ?? (isDraw ? '–' : currentPlayer)}
              </Text>
            </View>
            <View className="flex-1">
              <Text
                className={`text-base font-extrabold ${
                  winner === 'O' || (!winner && !isDraw && currentPlayer === 'O')
                    ? 'text-[#486235]'
                    : winner === 'X' || (!winner && !isDraw && currentPlayer === 'X')
                      ? 'text-[#8A2F24]'
                      : 'text-[#704827]'
                }`}
              >
                {statusText}
              </Text>
              <Text className="mt-0.5 text-xs font-medium text-[#8B6A49]">
                {winner || isDraw
                  ? 'Start a new round whenever you are ready.'
                  : 'Choose an empty square to place your mark.'}
              </Text>
            </View>
          </View>

          <View className="mb-4 rounded-[30px] border-[3px] border-[#4A2A18] bg-[#9B5C32] p-3 shadow-xl shadow-[#2A160D]">
            <View className="rounded-[24px] border-2 border-[#C98A55] bg-[#F3DEB2] p-2.5">
              <TicTacToeBoard
                board={board}
                disabled={Boolean(winner) || isDraw}
                onCellPress={handleCellPress}
                appearance="wood"
              />
            </View>
          </View>

          <Pressable
            onPress={resetGame}
            accessibilityRole="button"
            className="h-14 flex-row items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] shadow-lg shadow-[#2A160D] active:bg-[#71401F]"
          >
            <Text className="text-base font-extrabold tracking-wide text-white">
              {winner || isDraw ? 'Play Again' : 'Reset Game'}
            </Text>
            <RotateCcw
              size={18}
              color="#FFF1CE"
              strokeWidth={2.5}
              style={{ marginLeft: 12 }}
            />
          </Pressable>
        </View>
          </ScrollView>
        </View>
      </ImageBackground>
      <CelebrationCard
        visible={Boolean(winner) || isDraw}
        headline={isDraw ? "It's a Draw!" : winner ? `Player ${winner} wins!` : 'Match won!'}
        winnerLabel={isDraw ? 'Both players' : winner ? `Player ${winner}` : 'Player'}
        winnerMark={winner ?? 'X'}
        isDraw={isDraw}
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
    </SafeAreaView>
  );
}
