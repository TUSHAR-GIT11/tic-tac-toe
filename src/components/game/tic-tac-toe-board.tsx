import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

export type PlayerMark = 'X' | 'O';
export type BoardCell = PlayerMark | null;

type TicTacToeBoardProps = {
  board: BoardCell[];
  disabled: boolean;
  onCellPress: (index: number) => void;
  appearance?: 'default' | 'arena';
};

function AnimatedBoardMark({ mark }: { mark: BoardCell }) {
  const [scale] = useState(() => new Animated.Value(1));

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

  const colorClass =
    mark === 'X' ? 'text-cyan-500' : mark === 'O' ? 'text-pink-500' : 'text-transparent';

  return (
    <Animated.View style={{ opacity: scale, transform: [{ scale }] }}>
      <Text className={`text-6xl font-black ${colorClass}`}>{mark ?? ''}</Text>
    </Animated.View>
  );
}

export function TicTacToeBoard({
  board,
  disabled,
  onCellPress,
  appearance = 'default',
}: TicTacToeBoardProps) {
  return (
    <View
      className={`aspect-square w-full max-w-[360px] self-center ${
        appearance === 'arena' ? 'gap-2.5' : 'gap-3'
      }`}
    >
      {Array.from({ length: 3 }, (_, row) => (
        <View
          key={row}
          className={`flex-1 flex-row ${
            appearance === 'arena' ? 'gap-2.5' : 'gap-3'
          }`}
        >
          {Array.from({ length: 3 }, (_, column) => {
            const index = row * 3 + column;
            const mark = board[index] ?? null;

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
                  appearance === 'arena'
                    ? 'rounded-[22px] border border-white bg-white shadow-md shadow-violet-200/70 active:bg-violet-50'
                    : 'rounded-2xl border border-slate-800 bg-[#0D1321] active:bg-slate-800'
                }`}
              >
                {appearance === 'arena' ? (
                  <AnimatedBoardMark mark={mark} />
                ) : (
                  <Text
                    className={`text-6xl font-black ${
                      mark === 'X'
                        ? 'text-cyan-300'
                        : mark === 'O'
                          ? 'text-violet-400'
                          : 'text-transparent'
                    }`}
                  >
                    {mark ?? ''}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
