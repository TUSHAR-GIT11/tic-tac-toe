import { useEffect, useState } from 'react';
import { Animated, Modal, Text, View } from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { Coins, Flame, Sparkles } from 'lucide-react-native';
import { WinStreakIllustration } from '@/components/wallet/win-streak-illustration';
import { useRewardUnlockSound } from '@/hooks/use-reward-unlock-sound';

type WinStreakUnlockCelebrationProps = {
  visible: boolean;
  rewardAmount: 25 | 50 | 100;
  onDismiss: () => void;
};

const confettiPieces = [
  { left: '12%', top: 54, x: -22, y: -30, color: '#FFE28A', rotate: '-45deg' },
  { left: '25%', top: 28, x: -12, y: -38, color: '#F6AE24', rotate: '32deg' },
  { left: '43%', top: 18, x: -5, y: -42, color: '#FFF0A0', rotate: '65deg' },
  { left: '66%', top: 28, x: 8, y: -38, color: '#F4771B', rotate: '-35deg' },
  { left: '83%', top: 55, x: 22, y: -28, color: '#FFE28A', rotate: '48deg' },
  { left: '18%', top: 108, x: -27, y: 8, color: '#F4771B', rotate: '70deg' },
  { left: '80%', top: 112, x: 25, y: 10, color: '#F6D991', rotate: '-55deg' },
] as const;

export function WinStreakUnlockCelebration({
  visible,
  rewardAmount,
  onDismiss,
}: WinStreakUnlockCelebrationProps) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [cardScale] = useState(() => new Animated.Value(0.78));
  const [flameFloat] = useState(() => new Animated.Value(0));
  const [confetti] = useState(() =>
    confettiPieces.map(() => new Animated.Value(0))
  );
  const playRewardUnlockSound = useRewardUnlockSound();
  const milestone = rewardAmount === 25 ? 3 : rewardAmount === 50 ? 5 : 10;

  useEffect(() => {
    if (!visible) {
      opacity.setValue(0);
      cardScale.setValue(0.78);
      flameFloat.setValue(0);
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
        Animated.timing(flameFloat, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(flameFloat, {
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
    burst.start();
    playRewardUnlockSound();
    return () => {
      entrance.stop();
      float.stop();
      burst.stop();
    };
  }, [cardScale, confetti, flameFloat, opacity, playRewardUnlockSound, visible]);

  const flameTranslation = flameFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -7],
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
          accessibilityLabel="Dismiss win streak celebration"
        />
        <Animated.View
          className="w-full max-w-[370px] rounded-[32px] border-[3px] border-[#CFA65A] bg-[#171817] p-2 shadow-2xl shadow-[#E87913]"
          style={{
            opacity,
            transform: [{ scale: cardScale }],
            shadowColor: '#F4771B',
            shadowOpacity: 0.65,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 0 },
            elevation: 20,
          }}
        >
          <View className="relative items-center overflow-hidden rounded-[25px] border-2 border-[#F6D991] bg-[#211F1B] px-5 pb-5 pt-5">
            <View className="absolute -right-12 -top-14 h-40 w-40 rounded-full border-[18px] border-[#F4771B]/10" />
            <View className="absolute -bottom-16 -left-12 h-40 w-40 rounded-full border-[18px] border-[#F6D991]/10" />

            <View className="flex-row items-center rounded-full border border-[#8F6C35] bg-[#29251C] px-3 py-1.5">
              <Sparkles size={14} color="#F6D991" strokeWidth={2.5} />
              <Text className="mx-2 text-[9px] font-black uppercase tracking-[1.7px] text-[#F6D991]">
                Win streak milestone
              </Text>
              <Sparkles size={14} color="#F6D991" strokeWidth={2.5} />
            </View>

            <View className="relative mt-2 h-[166px] w-full items-center justify-center">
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
                style={{ transform: [{ translateY: flameTranslation }] }}
              >
                <WinStreakIllustration />
              </Animated.View>
            </View>

            <Text className="text-center text-[25px] font-black tracking-[-0.4px] text-[#FFF0C8]">
              {milestone} Wins in a Row!
            </Text>
            <Text className="mt-2 text-center text-[13px] font-medium leading-5 text-[#C9BFAE]">
              Incredible streak! Your bonus coins have been added to your wallet.
            </Text>

            <View className="mt-5 flex-row items-center rounded-full border border-[#8F6C35] bg-[#CFA65A]/15 px-4 py-2.5">
              <Flame size={18} color="#F6AE24" strokeWidth={2.6} />
              <Coins
                size={18}
                color="#F6D991"
                strokeWidth={2.4}
                style={{ marginLeft: 8 }}
              />
              <Text className="ml-2 text-[15px] font-extrabold text-[#F6D991]">
                +{rewardAmount} streak bonus
              </Text>
            </View>

            <View className="mt-5 w-full rounded-[19px] bg-[#8F6426] pb-1">
              <Pressable
                onPress={onDismiss}
                accessibilityRole="button"
                className="h-[54px] items-center justify-center rounded-[19px] border-2 border-[#FFE5A1] bg-[#D9AF62] active:bg-[#C99A49]"
              >
                <Text className="text-[15px] font-black text-[#2A1D0B]">
                  Continue
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
