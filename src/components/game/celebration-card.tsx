import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Text,
  View,
} from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { Coins, Handshake, Sparkles, Trophy } from 'lucide-react-native';
import type { PlayerMark } from '@/components/game/tic-tac-toe-board';

type CelebrationCardProps = {
  visible: boolean;
  headline: string;
  winnerLabel: string;
  winnerMark: PlayerMark;
  isDraw?: boolean;
  result?: 'win' | 'loss' | 'draw';
  resultKey?: string | null;
  message: string;
  coinsAwarded?: number;
  isCoinRewardLoading?: boolean;
  coinRewardError?: string | null;
  primaryLabel: string;
  onPrimaryPress: () => void;
  primaryDisabled?: boolean;
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };
};

export function CelebrationCard({
  visible,
  headline,
  winnerLabel,
  winnerMark,
  isDraw = false,
  result,
  resultKey,
  message,
  coinsAwarded,
  isCoinRewardLoading = false,
  coinRewardError = null,
  primaryLabel,
  onPrimaryPress,
  primaryDisabled = false,
  secondaryAction,
}: CelebrationCardProps) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.88));
  const victoryPlayer = useAudioPlayer(require('../../../assets/sounds/victory.mp3'));
  const failPlayer = useAudioPlayer(require('../../../assets/sounds/fail.mp3'));
  const drawPlayer = useAudioPlayer(require('../../../assets/sounds/draw.mp3'));
  const lastSoundKey = useRef<string | null>(null);

  useEffect(() => {
    if (!visible || !result || !resultKey) return;

    const soundKey = `${resultKey}:${result}`;
    if (lastSoundKey.current === soundKey) return;
    lastSoundKey.current = soundKey;
    let isCurrent = true;
    const player =
      result === 'win'
        ? victoryPlayer
        : result === 'loss'
          ? failPlayer
          : drawPlayer;

    void AsyncStorage.getItem('@tictactoe/sound-enabled')
      .then(async (storedValue) => {
        if (!isCurrent || storedValue === 'false') return;
        try {
          await player.seekTo(0);
          if (isCurrent) player.play();
        } catch {
          if (isCurrent) player.play();
        }
      })
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [drawPlayer, failPlayer, result, resultKey, victoryPlayer, visible]);

  useEffect(() => {
    if (!visible) {
      opacity.setValue(0);
      scale.setValue(0.88);
      return;
    }

    const animation = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: 14,
        stiffness: 180,
        mass: 0.8,
        useNativeDriver: true,
      }),
    ]);

    animation.start();
    return () => animation.stop();
  }, [opacity, scale, visible]);

  const markClass = isDraw
    ? 'border-[#78613A] bg-[#29251C] text-[#CFA65A]'
    : winnerMark === 'X'
      ? 'border-[#F6D991] bg-[#29251C] text-[#F6D991]'
      : 'border-[#FFEBC2] bg-[#29251C] text-[#FFEBC2]';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={secondaryAction?.onPress ?? (() => {})}
    >
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: 'rgba(12, 10, 7, 0.82)' }}
        accessibilityViewIsModal
      >
        <Animated.View
          className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3 shadow-2xl shadow-black"
          style={{
            opacity,
            transform: [{ scale }],
          }}
        >
          <View className="relative items-center overflow-hidden rounded-[23px] border-2 border-[#CFA65A] bg-[#211F1B] px-5 pb-5 pt-6">
            <View className="absolute -right-8 -top-9 h-24 w-24 rounded-full border-[12px] border-[#CFA65A]/20" />
            <View className="absolute -bottom-12 -left-8 h-24 w-24 rounded-full border-[12px] border-[#F6D991]/10" />

            <View className="mb-3 flex-row items-center">
              <Sparkles size={16} color="#F6D991" strokeWidth={2.5} />
              <Text className="mx-2 text-[10px] font-black uppercase tracking-[2px] text-[#CFA65A]">
                Match complete
              </Text>
              <Sparkles size={16} color="#F6D991" strokeWidth={2.5} />
            </View>

            <View
              className={`mb-4 h-[82px] w-[82px] items-center justify-center rounded-full border-[3px] ${markClass}`}
            >
              {isDraw ? (
                <Handshake size={38} color="#CFA65A" strokeWidth={2.2} />
              ) : (
                <Text className="text-[42px] font-black text-white">{winnerMark}</Text>
              )}
            </View>

            <Text
              accessibilityRole="header"
              className="text-center text-[26px] font-black tracking-[-0.5px] text-[#F5EBD8]"
            >
              {headline}
            </Text>

            <View className="mt-2 flex-row items-center rounded-full border border-[#78613A] bg-[#29251C] px-3 py-1.5">
              {isDraw ? (
                <Handshake size={15} color="#CFA65A" strokeWidth={2.2} />
              ) : (
                <Trophy size={15} color="#F6D991" strokeWidth={2.4} />
              )}
              <Text className="ml-1.5 text-xs font-extrabold text-[#F6D991]">
                {isDraw ? 'A well-matched game' : `${winnerLabel} · ${winnerMark}`}
              </Text>
            </View>

            <Text className="mt-3 text-center text-sm font-medium leading-5 text-[#BBAE95]">
              {message}
            </Text>

            {isCoinRewardLoading ? (
              <View className="mt-3 flex-row items-center rounded-full border border-[#78613A] bg-[#29251C] px-3 py-2">
                <ActivityIndicator size="small" color="#F6D991" />
                <Text className="ml-2 text-xs font-bold text-[#F6D991]">
                  Loading coin reward...
                </Text>
              </View>
            ) : coinRewardError ? (
              <Text
                accessibilityRole="alert"
                className="mt-3 text-center text-xs font-semibold text-[#F0A995]"
              >
                {coinRewardError}
              </Text>
            ) : coinsAwarded !== undefined && coinsAwarded > 0 ? (
              <View className="mt-3 flex-row items-center rounded-full border border-[#8F6C35] bg-[#CFA65A]/15 px-3 py-2">
                <Coins size={17} color="#F6D991" strokeWidth={2.4} />
                <Text className="ml-2 text-sm font-extrabold text-[#F6D991]">
                  +{coinsAwarded} coins earned
                </Text>
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={onPrimaryPress}
            disabled={primaryDisabled}
            accessibilityRole="button"
            className={`mt-3 h-12 items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] ${
              primaryDisabled ? 'opacity-50' : 'active:bg-[#B98A3F]'
            }`}
          >
            <Text className="text-sm font-extrabold tracking-wide text-[#17140E]">
              {primaryLabel}
            </Text>
          </Pressable>

          {secondaryAction && (
            <Pressable
              onPress={secondaryAction.onPress}
              accessibilityRole="button"
              className="mt-2 h-11 items-center justify-center rounded-2xl border border-[#78613A] bg-[#29251C] active:bg-[#332B1D]"
            >
              <Text className="text-sm font-bold text-[#F6D991]">
                {secondaryAction.label}
              </Text>
            </Pressable>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}
