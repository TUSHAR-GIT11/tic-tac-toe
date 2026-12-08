import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { getBestAiMove, getWinner } from '@/components/game/minimax';
import { saveAiGame } from '@/services/game/game-service';

function createEmptyBoard(): BoardCell[] {
  return Array.from({ length: 9 }, () => null);
}

export default function AiGameScreen() {
  const router = useRouter();
  const [board, setBoard] = useState<BoardCell[]>(createEmptyBoard);
  const [currentPlayer, setCurrentPlayer] = useState<PlayerMark>('X');
  const [saveStatus, setSaveStatus] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const hasSavedGame = useRef(false);
  const gameNumber = useRef(1);
  const winner = getWinner(board);
  const isDraw = !winner && board.every((cell) => cell !== null);
  const isAiThinking = currentPlayer === 'O' && !winner && !isDraw;

  const saveGame = useCallback(async () => {
    const savingGameNumber = gameNumber.current;
    hasSavedGame.current = true;
    setSaveStatus('saving');
    setSaveErrorMessage(null);

    try {
      await saveAiGame(board, winner);
      if (gameNumber.current === savingGameNumber) {
        setSaveStatus('saved');
      }
    } catch (error) {
      if (gameNumber.current === savingGameNumber) {
        hasSavedGame.current = false;
        setSaveStatus('error');
        setSaveErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to save this game. Please try again.'
        );
      }
    }
  }, [board, winner]);

  useEffect(() => {
    if ((!winner && !isDraw) || hasSavedGame.current) {
      return;
    }

    hasSavedGame.current = true;
    console.info('[AI game] Terminal state reached; invoking save', {
      gameNumber: gameNumber.current,
      winner,
      isDraw,
    });
    void saveGame();
  }, [board, isDraw, saveGame, winner]);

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
    gameNumber.current += 1;
    hasSavedGame.current = false;
    setSaveStatus('idle');
    setSaveErrorMessage(null);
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
              Play vs AI
            </Text>
            <Text className="mt-1 text-sm font-medium text-[#DEC49A]">
              Think ahead and challenge the AI
            </Text>
          </View>

          <View className="mb-4 flex-row">
            <View
              className={`mr-3 flex-1 flex-row items-center rounded-2xl border-2 p-3 shadow-md shadow-[#2A160D] ${
                winner === 'X' || (!winner && !isDraw && currentPlayer === 'X')
                  ? 'border-[#A23B27] bg-[#FFF7DF]'
                  : 'border-[#C79A61] bg-[#F3DEB2]'
              }`}
            >
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#C79A61] bg-[#F2D7A3]">
                <Text className="text-2xl font-black text-[#A23B27]">X</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#8B6A49]">
                  You
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#412718]">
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
                  ? 'border-[#5A7A43] bg-[#FFF7DF]'
                  : 'border-[#C79A61] bg-[#F3DEB2]'
              }`}
            >
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-[#C79A61] bg-[#E6EBCF]">
                <Text className="text-2xl font-black text-[#5A7A43]">O</Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#8B6A49]">
                  Opponent
                </Text>
                <Text className="mt-0.5 text-xs font-semibold text-[#412718]">
                  {winner === 'O' ? 'Winner' : isAiThinking ? 'Thinking' : 'AI'}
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
                    : isAiThinking
                      ? 'border-[#77915B] bg-[#FFF7DF]'
                      : 'border-[#BE7B3F] bg-[#FFF7DF]'
            }`}
          >
            {isAiThinking && (
              <ActivityIndicator
                size="small"
                color="#5A7A43"
                className="mr-3"
              />
            )}
            <View
              className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${
                winner === 'O' || isAiThinking
                  ? 'bg-[#E6EBCF]'
                  : winner === 'X' || (!isDraw && !winner)
                    ? 'bg-[#F3D2C0]'
                    : 'bg-[#E5C58D]'
              }`}
            >
              <Text
                className={`text-lg font-black ${
                  winner === 'O' || isAiThinking
                    ? 'text-[#5A7A43]'
                    : winner === 'X' || (!isDraw && !winner)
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
                  winner === 'O' || isAiThinking
                    ? 'text-[#486235]'
                    : winner === 'X' || (!isDraw && !winner)
                      ? 'text-[#8A2F24]'
                      : 'text-[#704827]'
                }`}
              >
                {statusText}
              </Text>
              <Text
                className={`mt-0.5 text-xs font-medium ${
                  saveStatus === 'error' ? 'text-[#8A2F24]' : 'text-[#8B6A49]'
                }`}
              >
                {winner || isDraw
                  ? saveStatus === 'error'
                    ? saveErrorMessage
                    : saveStatus === 'saved'
                      ? 'Game saved to your history.'
                      : 'Saving game to your history...'
                  : isAiThinking
                    ? 'Calculating the best move'
                    : 'Choose an empty square to play.'}
              </Text>
              {saveStatus === 'error' && (
                <Pressable
                  onPress={() => void saveGame()}
                  accessibilityRole="button"
                  className="mt-2 self-start rounded-full border border-[#8A2F24] px-3 py-1"
                >
                  <Text className="text-xs font-bold text-[#8A2F24]">
                    Retry saving
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          <View className="mb-4 rounded-[30px] border-[3px] border-[#4A2A18] bg-[#9B5C32] p-3 shadow-xl shadow-[#2A160D]">
            <View className="rounded-[24px] border-2 border-[#C98A55] bg-[#F3DEB2] p-2.5">
              <TicTacToeBoard
                board={board}
                disabled={currentPlayer !== 'X' || Boolean(winner) || isDraw}
                onCellPress={handleHumanMove}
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
        headline={isDraw ? "It's a Draw!" : winner === 'X' ? 'You win!' : 'AI wins!'}
        winnerLabel={isDraw ? 'Both players' : winner === 'X' ? 'You' : 'AI'}
        winnerMark={winner ?? 'X'}
        isDraw={isDraw}
        message={
          isDraw
            ? 'Neither side found a winning line. Want to try again?'
            : winner === 'X'
              ? 'Three in a row—beautifully played!'
              : 'The AI found a winning line. Ready for another round?'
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
