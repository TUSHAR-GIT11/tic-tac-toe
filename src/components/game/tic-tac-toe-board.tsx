import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

export type PlayerMark = 'X' | 'O';
export type BoardCell = PlayerMark | null;

const WINNING_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

type TicTacToeBoardProps = {
  board: BoardCell[];
  disabled: boolean;
  onCellPress: (index: number) => void;
  appearance?: 'default' | 'arena' | 'wood';
};

function AnimatedBoardMark({
  mark,
  appearance,
  winning,
}: {
  mark: BoardCell;
  appearance: 'default' | 'arena' | 'wood';
  winning: boolean;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const [winPulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!mark) {
      scale.setValue(1);
      return;
    }

    scale.setValue(0.72);
    const animation = Animated.spring(scale, {
      toValue: 1,
      tension: 180,
      friction: 9,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [mark, scale]);

  useEffect(() => {
    if (!winning) {
      winPulse.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(winPulse, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(winPulse, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 6 }
    );

    animation.start();
    return () => animation.stop();
  }, [winPulse, winning]);

  const colorClass =
    appearance === 'wood'
      ? mark === 'X'
        ? 'text-[#A23B27]'
        : mark === 'O'
          ? 'text-[#5A7A43]'
          : 'text-transparent'
      : mark === 'X'
        ? appearance === 'arena'
          ? 'text-cyan-500'
          : 'text-cyan-300'
        : mark === 'O'
          ? appearance === 'arena'
            ? 'text-pink-500'
            : 'text-violet-400'
          : 'text-transparent';

  return (
    <Animated.View style={{ opacity: scale, transform: [{ scale }] }}>
      <Animated.View
        style={{
          transform: [
            {
              scale: winPulse.interpolate({
                inputRange: [0, 1],
                outputRange: [1, winning ? 1.22 : 1],
              }),
            },
            {
              rotate: winPulse.interpolate({
                inputRange: [0, 1],
                outputRange: [
                  '0deg',
                  winning && mark === 'X' ? '-5deg' : '5deg',
                ],
              }),
            },
          ],
        }}
      >
        <Text className={`text-6xl font-black ${colorClass}`}>
          {mark ?? ''}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

function getWinningLine(board: BoardCell[]): readonly number[] {
  for (const [first, second, third] of WINNING_LINES) {
    const mark = board[first];
    if (mark && mark === board[second] && mark === board[third]) {
      return [first, second, third];
    }
  }

  return [];
}

export function TicTacToeBoard({
  board,
  disabled,
  onCellPress,
  appearance = 'default',
}: TicTacToeBoardProps) {
  const winningLine = getWinningLine(board);

  return (
    <View
      className={`aspect-square w-full max-w-[360px] self-center ${
        appearance === 'default' ? 'gap-3' : 'gap-2.5'
      }`}
    >
      {Array.from({ length: 3 }, (_, row) => (
        <View
          key={row}
          className={`flex-1 flex-row ${
            appearance === 'default' ? 'gap-3' : 'gap-2.5'
          }`}
        >
          {Array.from({ length: 3 }, (_, column) => {
            const index = row * 3 + column;
            const mark = board[index] ?? null;
            const isWinningCell = winningLine.includes(index);

            return (
              <Pressable
                key={index}
                onPress={() => onCellPress(index)}
                disabled={disabled || mark !== null}
                accessibilityRole="button"
                accessibilityLabel={`Row ${row + 1}, column ${column + 1}${
                  mark ? `, ${mark}` : ', empty'
                }`}
                className={`flex-1 items-center justify-center ${
                  appearance === 'wood'
                    ? isWinningCell
                      ? 'rounded-[18px] border-2 border-[#A23B27] bg-[#FFE2A3] shadow-md shadow-[#C79A61]'
                      : 'rounded-[18px] border-2 border-[#BE7B3F] bg-[#FFF1CE] shadow-sm shadow-[#C79A61] active:bg-[#F2D7A3]'
                    : appearance === 'arena'
                      ? isWinningCell
                        ? 'rounded-[22px] border-2 border-amber-500 bg-amber-100 shadow-lg shadow-amber-200'
                        : 'rounded-[22px] border border-white bg-white shadow-md shadow-violet-200/70 active:bg-violet-50'
                      : isWinningCell
                        ? 'rounded-2xl border-2 border-amber-400 bg-amber-950'
                        : 'rounded-2xl border border-slate-800 bg-[#0D1321] active:bg-slate-800'
                }`}
              >
                <AnimatedBoardMark
                  mark={mark}
                  appearance={appearance}
                  winning={isWinningCell}
                />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
