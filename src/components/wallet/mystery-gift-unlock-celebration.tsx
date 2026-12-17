import { useEffect, useState } from 'react';
import { Animated, Modal, Text, View } from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { Gift, Sparkles } from 'lucide-react-native';
import { MysteryGiftIllustration } from '@/components/wallet/mystery-gift-illustration';

type MysteryGiftUnlockCelebrationProps = {
  visible: boolean;
  onClaim: () => void;
  onDismiss: () => void;
};

const confettiPieces = [
  { left: '12%', top: 54, x: -22, y: -30, color: '#FFE28A', rotate: '-45deg' },
  { left: '25%', top: 28, x: -12, y: -38, color: '#C77DFF', rotate: '32deg' },
  { left: '43%', top: 18, x: -5, y: -42, color: '#F6D991', rotate: '65deg' },
  { left: '66%', top: 28, x: 8, y: -38, color: '#A85AE8', rotate: '-35deg' },
  { left: '83%', top: 55, x: 22, y: -28, color: '#FFE28A', rotate: '48deg' },
  { left: '18%', top: 108, x: -27, y: 8, color: '#A85AE8', rotate: '70deg' },
  { left: '80%', top: 112, x: 25, y: 10, color: '#F6D991', rotate: '-55deg' },
] as const;

export function MysteryGiftUnlockCelebration({
  visible,
  onClaim,
  onDismiss,
}: MysteryGiftUnlockCelebrationProps) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [cardScale] = useState(() => new Animated.Value(0.78));
  const [chestFloat] = useState(() => new Animated.Value(0));
  const [haloPulse] = useState(() => new Animated.Value(0));
  const [confetti] = useState(() =>
    confettiPieces.map(() => new Animated.Value(0))
  );

  useEffect(() => {
    if (!visible) {
      opacity.setValue(0);
      cardScale.setValue(0.78);
      chestFloat.setValue(0);
      haloPulse.setValue(0);
      confetti.forEach((piece) => piece.setValue(0));
      return;
    }

    const entrance = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        damping: 12,
        stiffness: 170,
        mass: 0.75,
        useNativeDriver: true,
      }),
    ]);
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(chestFloat, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(chestFloat, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(haloPulse, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(haloPulse, {
          toValue: 0,
          duration: 850,
          useNativeDriver: true,
        }),
      ])
    );
    const burst = Animated.stagger(
      45,
      confetti.map((piece) =>
        Animated.timing(piece, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        })
      )
    );

    entrance.start();
    float.start();
    pulse.start();
    burst.start();
    return () => {
      entrance.stop();
      float.stop();
      pulse.stop();
      burst.stop();
    };
  }, [cardScale, chestFloat, confetti, haloPulse, opacity, visible]);

  const chestTranslation = chestFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -7],
  });
  const haloOpacity = haloPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.9],
  });
  const haloScale = haloPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1.08],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View
        className="flex-1 items-center justify-center px-5 py-5"
        style={{ backgroundColor: 'rgba(8, 5, 12, 0.88)' }}
        accessibilityViewIsModal
      >
        <Pressable
          className="absolute inset-0"
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss mystery gift celebration"
        />
        <Animated.View
          className="w-full max-w-[370px] rounded-[32px] border-[3px] border-[#CFA65A] bg-[#171817] p-2 shadow-2xl shadow-[#A83DE8]"
          style={{
            opacity,
            transform: [{ scale: cardScale }],
            shadowColor: '#B047F1',
            shadowOpacity: 0.72,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 0 },
            elevation: 20,
          }}
        >
          <View className="relative items-center overflow-hidden rounded-[25px] border-2 border-[#F6D991] bg-[#211F1B] px-5 pb-5 pt-5">
            <View className="absolute -right-12 -top-14 h-40 w-40 rounded-full border-[18px] border-[#A83DE8]/10" />
            <View className="absolute -bottom-16 -left-12 h-40 w-40 rounded-full border-[18px] border-[#F6D991]/10" />

            <View className="flex-row items-center rounded-full border border-[#8F6C35] bg-[#29251C] px-3 py-1.5">
              <Sparkles size={14} color="#F6D991" strokeWidth={2.5} />
              <Text className="mx-2 text-[9px] font-black uppercase tracking-[1.7px] text-[#F6D991]">
                Mystery reward unlocked
              </Text>
              <Sparkles size={14} color="#F6D991" strokeWidth={2.5} />
            </View>

            <View className="relative mt-2 h-[166px] w-full items-center justify-center">
              <Animated.View
                className="absolute h-[128px] w-[128px] rounded-full border-[16px] border-[#A83DE8]/15 bg-[#A83DE8]/10"
                style={{
                  opacity: haloOpacity,
                  transform: [{ scale: haloScale }],
                }}
              />
              {confettiPieces.map((piece, index) => {
                const progress = confetti[index];
                const translateX = progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, piece.x],
                });
                const translateY = progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, piece.y],
                });
                const rotation = progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', piece.rotate],
                });

                return (
                  <Animated.View
                    key={index}
                    className="absolute h-2 w-2 rounded-[2px]"
                    style={{
                      left: piece.left,
                      top: piece.top,
                      backgroundColor: piece.color,
                      opacity: progress.interpolate({
                        inputRange: [0, 0.18, 1],
                        outputRange: [0, 1, 0.8],
                      }),
                      transform: [
                        { translateX },
                        { translateY },
                        { rotateZ: rotation },
                      ],
                    }}
                  />
                );
              })}
              <Animated.View
                className="h-[150px] w-[150px]"
                style={{ transform: [{ translateY: chestTranslation }] }}
              >
                <MysteryGiftIllustration />
              </Animated.View>
            </View>

            <Text className="text-center text-[25px] font-black tracking-[-0.4px] text-[#FFF0C8]">
              Mystery Gift Unlocked!
            </Text>
            <Text className="mt-2 text-center text-[13px] font-medium leading-5 text-[#C9BFAE]">
              10 matches complete! Your gift is ready to claim.
            </Text>

            <View className="mt-5 w-full rounded-[19px] bg-[#8F6426] pb-1">
              <Pressable
                onPress={onClaim}
                accessibilityRole="button"
                className="h-[54px] flex-row items-center justify-center rounded-[19px] border-2 border-[#FFE5A1] bg-[#D9AF62] active:bg-[#C99A49]"
              >
                <Gift size={20} color="#2A1D0B" strokeWidth={2.7} />
                <Text className="ml-2 text-[15px] font-black text-[#2A1D0B]">
                  Claim Mystery Gift
                </Text>
              </Pressable>
            </View>
            <Pressable
              onPress={onDismiss}
              accessibilityRole="button"
              className="mt-2 h-9 items-center justify-center px-4"
            >
              <Text className="text-[12px] font-bold text-[#BBAE95]">
                Maybe later
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
