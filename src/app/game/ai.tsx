import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BackButton } from '@/components/ui/back-button';
import { TicTacToeBoard } from '@/components/game/tic-tac-toe-board';
import type {
  BoardCell,
  PlayerMark,
} from '@/components/game/tic-tac-toe-board';
import { getBestAiMove, getWinner } from '@/components/game/minimax';

function createEmptyBoard(): BoardCell[] {
  return Array.from({ length: 9 }, () => null);
}

export default function AiGameScreen() {
  const router = useRouter();
  const [board, setBoard] = useState<BoardCell[]>(createEmptyBoard);
  const [currentPlayer, setCurrentPlayer] = useState<PlayerMark>('X');
  const winner = getWinner(board);
  const isDraw = !winner && board.every((cell) => cell !== null);
  const isAiThinking = currentPlayer === 'O' && !winner && !isDraw;

  useEffect(() => {
    if (!isAiThinking) {
      return;
    }

    const timeout = setTimeout(() => {
      const aiMove = getBestAiMove(board);
      if (aiMove === null) {
        return;
      }

      const nextBoard = [...board];
      nextBoard[aiMove] = 'O';
      setBoard(nextBoard);
      setCurrentPlayer('X');
    }, 350);

    return () => clearTimeout(timeout);
  }, [board, isAiThinking]);

  const handleHumanMove = (index: number) => {
    if (currentPlayer !== 'X' || winner || isDraw || board[index] !== null) {
      return;
    }

    const nextBoard = [...board];
    nextBoard[index] = 'X';
    setBoard(nextBoard);

    if (!getWinner(nextBoard) && nextBoard.some((cell) => cell === null)) {
      setCurrentPlayer('O');
    }
  };

  const resetGame = () => {
    setBoard(createEmptyBoard());
    setCurrentPlayer('X');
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
    <SafeAreaView className="flex-1 bg-[#F1EEFF]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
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
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#302080] shadow-md shadow-violet-300">
              <Text className="text-sm font-black">
                <Text className="text-cyan-300">X</Text>
                <Text className="text-pink-400">O</Text>
              </Text>
            </View>
          </View>

          <View className="mb-5 items-center">
            <Text className="text-[30px] font-black tracking-tight text-slate-950">
              Play vs AI
            </Text>
            <Text className="mt-1 text-sm font-medium text-indigo-900/70">
              Think ahead and challenge the AI
            </Text>
          </View>

          <View className="mb-4 flex-row">
            <View
              className={`mr-3 flex-1 flex-row items-center rounded-2xl border p-3 shadow-md shadow-violet-200 ${
                winner === 'X' || (!winner && !isDraw && currentPlayer === 'X')
                  ? 'border-cyan-200 bg-white'
                  : 'border-violet-100 bg-white/80'
              }`}
            >
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-cyan-50">
                <Text className="text-2xl font-black text-cyan-500">X</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-indigo-900/50">
                  You
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-slate-800">
                  {winner === 'X'
                    ? 'Winner'
                    : currentPlayer === 'X' && !isDraw
                      ? 'Your turn'
                      : 'Player'}
                </Text>
              </View>
            </View>
            <View
              className={`flex-1 flex-row items-center rounded-2xl border p-3 shadow-md shadow-violet-200 ${
                winner === 'O' || isAiThinking
                  ? 'border-pink-200 bg-white'
                  : 'border-violet-100 bg-white/80'
              }`}
            >
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-pink-50">
                <Text className="text-2xl font-black text-pink-500">O</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-indigo-900/50">
                  Opponent
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-slate-800">
                  {winner === 'O' ? 'Winner' : isAiThinking ? 'Thinking' : 'AI'}
                </Text>
              </View>
            </View>
          </View>

          <View
            className={`mb-4 flex-row items-center rounded-2xl border px-4 py-3 ${
              winner === 'X'
                ? 'border-cyan-200 bg-cyan-50'
                : winner === 'O'
                  ? 'border-pink-200 bg-pink-50'
                  : isDraw
                    ? 'border-violet-200 bg-white'
                    : isAiThinking
                      ? 'border-pink-100 bg-white/90'
                      : 'border-cyan-100 bg-white/90'
            }`}
          >
            {isAiThinking && (
              <ActivityIndicator
                size="small"
                color="#EC4899"
                className="mr-3"
              />
            )}
            <View
              className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${
                winner === 'O' || isAiThinking
                  ? 'bg-pink-100'
                  : winner === 'X' || (!isDraw && !winner)
                    ? 'bg-cyan-100'
                    : 'bg-violet-100'
              }`}
            >
              <Text
                className={`text-lg font-black ${
                  winner === 'O' || isAiThinking
                    ? 'text-pink-600'
                    : winner === 'X' || (!isDraw && !winner)
                      ? 'text-cyan-600'
                      : 'text-violet-700'
                }`}
              >
                {winner ?? (isDraw ? '–' : currentPlayer)}
              </Text>
            </View>
            <View className="flex-1">
              <Text
                className={`text-base font-extrabold ${
                  winner === 'O' || isAiThinking
                    ? 'text-pink-700'
                    : winner === 'X' || (!isDraw && !winner)
                      ? 'text-cyan-700'
                      : 'text-violet-800'
                }`}
              >
                {statusText}
              </Text>
              <Text className="mt-0.5 text-xs font-medium text-indigo-950/60">
                {winner || isDraw
                  ? 'Start a new round whenever you are ready.'
                  : isAiThinking
                    ? 'Calculating the best move'
                    : 'Choose an empty square to play.'}
              </Text>
            </View>
          </View>

          <View className="mb-4 rounded-[30px] border border-white bg-white/80 p-3 shadow-xl shadow-violet-200/70">
            <View className="rounded-[24px] bg-[#F0EDFF] p-2.5">
              <TicTacToeBoard
                board={board}
                disabled={currentPlayer !== 'X' || Boolean(winner) || isDraw}
                onCellPress={handleHumanMove}
                appearance="arena"
              />
            </View>
          </View>

          <Pressable
            onPress={resetGame}
            accessibilityRole="button"
            className="h-14 flex-row items-center justify-center rounded-full bg-violet-700 shadow-lg shadow-violet-300 active:bg-violet-800"
          >
            <Text className="text-base font-extrabold tracking-wide text-white">
              {winner || isDraw ? 'Play Again' : 'Reset Game'}
            </Text>
            <Text className="ml-3 text-lg font-bold text-white">
              {winner || isDraw ? '↻' : '→'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
