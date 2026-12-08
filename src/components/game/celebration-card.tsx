import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Handshake, Sparkles, Trophy } from 'lucide-react-native';
import type { PlayerMark } from '@/components/game/tic-tac-toe-board';

type CelebrationCardProps = {
  visible: boolean;
  headline: string;
  winnerLabel: string;
  winnerMark: PlayerMark;
  isDraw?: boolean;
  message: string;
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
  message,
  primaryLabel,
  onPrimaryPress,
  primaryDisabled = false,
  secondaryAction,
}: CelebrationCardProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.88)).current;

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
    ? 'border-[#C79A61] bg-[#F3DEB2] text-[#8B5030]'
    : winnerMark === 'X'
      ? 'border-[#A23B27] bg-[#F3D2C0] text-[#A23B27]'
      : 'border-[#5A7A43] bg-[#E6EBCF] text-[#5A7A43]';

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
        style={{ backgroundColor: 'rgba(37, 18, 8, 0.76)' }}
        accessibilityViewIsModal
      >
        <Animated.View
          className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#4A2A18] bg-[#F3DEB2] p-3 shadow-2xl shadow-[#120B07]"
          style={{
            opacity,
            transform: [{ scale }],
          }}
        >
          <View className="relative items-center overflow-hidden rounded-[23px] border-2 border-[#C98A55] bg-[#FFF7DF] px-5 pb-5 pt-6">
            <View className="absolute -right-8 -top-9 h-24 w-24 rounded-full border-[12px] border-[#F2D7A3]/60" />
            <View className="absolute -bottom-12 -left-8 h-24 w-24 rounded-full border-[12px] border-[#E6EBCF]/70" />

            <View className="mb-3 flex-row items-center">
              <Sparkles size={16} color="#BE7B3F" strokeWidth={2.5} />
              <Text className="mx-2 text-[10px] font-black uppercase tracking-[2px] text-[#8B5030]">
                Match complete
              </Text>
              <Sparkles size={16} color="#BE7B3F" strokeWidth={2.5} />
            </View>

            <View
              className={`mb-4 h-[82px] w-[82px] items-center justify-center rounded-full border-[3px] ${markClass}`}
            >
              {isDraw ? (
                <Handshake size={38} color="#8B5030" strokeWidth={2.2} />
              ) : (
                <Text className="text-[42px] font-black">{winnerMark}</Text>
              )}
            </View>

            <Text
              accessibilityRole="header"
              className="text-center text-[26px] font-black tracking-[-0.5px] text-[#412718]"
            >
              {headline}
            </Text>

            <View className="mt-2 flex-row items-center rounded-full border border-[#E5C58D] bg-[#F3DEB2] px-3 py-1.5">
              {isDraw ? (
                <Handshake size={15} color="#8B5030" strokeWidth={2.2} />
              ) : (
                <Trophy size={15} color="#8B5030" strokeWidth={2.4} />
              )}
              <Text className="ml-1.5 text-xs font-extrabold text-[#704827]">
                {isDraw ? 'A well-matched game' : `${winnerLabel} · ${winnerMark}`}
              </Text>
            </View>

            <Text className="mt-3 text-center text-sm font-medium leading-5 text-[#806044]">
              {message}
            </Text>
          </View>

          <Pressable
            onPress={onPrimaryPress}
            disabled={primaryDisabled}
            accessibilityRole="button"
            className={`mt-3 h-12 items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] ${
              primaryDisabled ? 'opacity-50' : 'active:bg-[#71401F]'
            }`}
          >
            <Text className="text-sm font-extrabold tracking-wide text-[#FFF7DF]">
              {primaryLabel}
            </Text>
          </Pressable>

          {secondaryAction && (
            <Pressable
              onPress={secondaryAction.onPress}
              accessibilityRole="button"
              className="mt-2 h-11 items-center justify-center rounded-2xl border-2 border-[#C79A61] bg-[#F3DEB2] active:bg-[#E5C58D]"
            >
              <Text className="text-sm font-bold text-[#704827]">
                {secondaryAction.label}
              </Text>
            </Pressable>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}
