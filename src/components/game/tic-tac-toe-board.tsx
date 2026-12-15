import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { haptics } from '@/utils/haptics';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';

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

type WinningLinePresentation = {
  left: string;
  top: string;
  width: string;
  rotation: string;
};

const WINNING_LINE_PRESENTATIONS: Record<string, WinningLinePresentation> = {
  '0,1,2': { left: '12%', top: '16.67%', width: '76%', rotation: '0deg' },
  '3,4,5': { left: '12%', top: '50%', width: '76%', rotation: '0deg' },
  '6,7,8': { left: '12%', top: '83.33%', width: '76%', rotation: '0deg' },
  '0,3,6': { left: '-21.33%', top: '50%', width: '76%', rotation: '90deg' },
  '1,4,7': { left: '12%', top: '50%', width: '76%', rotation: '90deg' },
  '2,5,8': { left: '45.33%', top: '50%', width: '76%', rotation: '90deg' },
  '0,4,8': { left: '3%', top: '50%', width: '94%', rotation: '45deg' },
  '2,4,6': { left: '3%', top: '50%', width: '94%', rotation: '-45deg' },
};

type TicTacToeBoardProps = {
  board: BoardCell[];
  disabled: boolean;
  onCellPress: (index: number) => void;
  appearance?: 'default' | 'arena' | 'wood' | 'arcade';
};

function AnimatedBoardMark({
  mark,
  appearance,
  winning,
}: {
  mark: BoardCell;
  appearance: 'default' | 'arena' | 'wood' | 'arcade';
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
      : appearance === 'arcade'
        ? mark === 'X'
          ? 'text-[#F6D991]'
          : mark === 'O'
            ? 'text-[#FFEBC2]'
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

export function getWinningLine(board: BoardCell[]): readonly number[] {
  for (const [first, second, third] of WINNING_LINES) {
    const mark = board[first];
    if (mark && mark === board[second] && mark === board[third]) {
      return [first, second, third];
    }
  }

  return [];
}

function getWinningLinePresentation(
  winningLine: readonly number[]
): WinningLinePresentation | null {
  return WINNING_LINE_PRESENTATIONS[winningLine.join(',')] ?? null;
}

function getCellStyle(
  appearance: 'default' | 'arena' | 'wood' | 'arcade',
  isWinningCell: boolean
): ViewStyle {
  const baseStyle: ViewStyle = {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  };

  if (appearance === 'wood') {
    return {
      ...baseStyle,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: isWinningCell ? '#A23B27' : '#BE7B3F',
      backgroundColor: isWinningCell ? '#FFE2A3' : '#FFF1CE',
      shadowColor: '#C79A61',
      shadowOpacity: isWinningCell ? 0.25 : 0.12,
      shadowRadius: isWinningCell ? 4 : 2,
      shadowOffset: { width: 0, height: isWinningCell ? 4 : 1 },
      elevation: isWinningCell ? 4 : 1,
    };
  }

  if (appearance === 'arcade') {
    return {
      ...baseStyle,
      borderRadius: 18,
      borderWidth: isWinningCell ? 2 : 1,
      borderColor: isWinningCell ? '#F6D991' : '#78613A',
      backgroundColor: isWinningCell ? '#40341E' : '#181711',
      ...(isWinningCell
        ? {
            shadowColor: '#CFA65A',
            shadowOpacity: 0.4,
            shadowRadius: 8,
            elevation: 8,
          }
        : {}),
    };
  }

  if (appearance === 'arena') {
    return {
      ...baseStyle,
      borderRadius: 22,
      borderWidth: isWinningCell ? 2 : 1,
      borderColor: isWinningCell ? '#F59E0B' : '#FFFFFF',
      backgroundColor: isWinningCell ? '#FEF3C7' : '#FFFFFF',
      shadowColor: isWinningCell ? '#FDE68A' : '#DDD6FE',
      shadowOpacity: isWinningCell ? 0.5 : 0.7,
      shadowRadius: isWinningCell ? 8 : 4,
      shadowOffset: { width: 0, height: isWinningCell ? 4 : 2 },
      elevation: isWinningCell ? 8 : 4,
    };
  }

  return {
    ...baseStyle,
    borderRadius: 16,
    borderWidth: isWinningCell ? 2 : 1,
    borderColor: isWinningCell ? '#FBBF24' : '#1E293B',
    backgroundColor: isWinningCell ? '#451A03' : '#0D1321',
  };
}

export function TicTacToeBoard({
  board,
  disabled,
  onCellPress,
  appearance = 'default',
}: TicTacToeBoardProps) {
  const movePlayer = useAudioPlayer(require('../../../assets/sounds/xo.wav'));
  const previousBoard = useRef<BoardCell[] | null>(null);
  const localMoveSound = useRef<{ index: number; at: number } | null>(null);
  const [pressedCell, setPressedCell] = useState<number | null>(null);
  const [winLineProgress] = useState(() => new Animated.Value(0));
  const winningLine = getWinningLine(board);
  const winningLineKey = winningLine.join(',');
  const winningLinePresentation = getWinningLinePresentation(winningLine);
  const winningMark = winningLine.length > 0 ? board[winningLine[0]] : null;
  const playMoveSound = useCallback(() => {
    if (movePlayer.currentTime === 0) {
      movePlayer.play();
      return;
    }

    void movePlayer
      .seekTo(0)
      .then(() => movePlayer.play())
      .catch(() => movePlayer.play());
  }, [movePlayer]);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    const previous = previousBoard.current;
    previousBoard.current = [...board];

    if (!previous) return;

    const addedMoveIndex = board.findIndex(
      (mark, index) => mark !== null && previous[index] === null
    );
    if (addedMoveIndex !== -1) {
      const playedFromTap =
        localMoveSound.current?.index === addedMoveIndex &&
        Date.now() - localMoveSound.current.at < 3000;
      localMoveSound.current = null;
      if (!playedFromTap) {
        playMoveSound();
      }
    }
  }, [board, movePlayer, playMoveSound]);

  useEffect(() => {
    if (!winningLineKey) {
      winLineProgress.setValue(0);
      return;
    }

    const animation = Animated.timing(winLineProgress, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [winLineProgress, winningLineKey]);

  return (
    <View
      className={`relative aspect-square w-full max-w-[360px] self-center ${
        appearance === 'default' ? 'gap-3' : 'gap-2.5'
      }`}
    >
      {winningLinePresentation && winningMark && (
        <View className="absolute inset-0" pointerEvents="none">
          <Animated.View
            style={{
              position: 'absolute',
              left: winningLinePresentation.left,
              top: winningLinePresentation.top,
              width: winningLinePresentation.width,
              height: 4,
              marginTop: -2,
              borderRadius: 2,
              backgroundColor: winningMark === 'X' ? '#F6D991' : '#FFEBC2',
              shadowColor: winningMark === 'X' ? '#F6D991' : '#FFEBC2',
              shadowOpacity: 0.9,
              shadowRadius: 9,
              elevation: 6,
              transform: [
                { rotate: winningLinePresentation.rotation },
                { scaleX: winLineProgress },
              ],
            }}
          />
        </View>
      )}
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
            const cellStyle = getCellStyle(appearance, isWinningCell);
            const pressedBackgroundColor =
              appearance === 'wood'
                ? '#F2D7A3'
                : appearance === 'arcade'
                  ? '#2D2619'
                  : appearance === 'arena'
                    ? '#F5F3FF'
                    : '#1E293B';

            return (
              <Pressable
                key={index}
                hapticOnPress={false}
                onPress={() => {
                  if (disabled) return;
                  if (mark !== null) {
                    void haptics.invalidMove();
                    return;
                  }
                  localMoveSound.current = { index, at: Date.now() };
                  playMoveSound();
                  onCellPress(index);
                }}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`Row ${row + 1}, column ${column + 1}${
                  mark ? `, ${mark}` : ', empty'
                }`}
                onPressIn={() => {
                  if (mark === null) setPressedCell(index);
                }}
                onPressOut={() => setPressedCell(null)}
                style={
                  pressedCell === index && !disabled
                    ? { ...cellStyle, backgroundColor: pressedBackgroundColor }
                    : cellStyle
                }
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
