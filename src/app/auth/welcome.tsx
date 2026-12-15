import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowRight, CheckCircle2, Coins, Sparkles } from 'lucide-react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { useAuth } from '@/contexts/auth-context';
import { ArcadeTheme } from '@/constants/theme';

function WelcomeChest() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 240 190">
      <Defs>
        <RadialGradient id="welcomeGlow" cx="120" cy="96" r="115">
          <Stop offset="0%" stopColor="#FFE795" stopOpacity="0.5" />
          <Stop offset="55%" stopColor="#E6A936" stopOpacity="0.17" />
          <Stop offset="100%" stopColor="#E6A936" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="chestRed" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#F44D4D" />
          <Stop offset="48%" stopColor="#C92335" />
          <Stop offset="100%" stopColor="#751A2E" />
        </LinearGradient>
        <LinearGradient id="chestGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#FFF2B3" />
          <Stop offset="35%" stopColor="#FFD66A" />
          <Stop offset="72%" stopColor="#D99429" />
          <Stop offset="100%" stopColor="#9F5D17" />
        </LinearGradient>
        <LinearGradient id="chestInterior" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#70212D" />
          <Stop offset="100%" stopColor="#291520" />
        </LinearGradient>
      </Defs>

      <Ellipse cx="120" cy="96" rx="112" ry="88" fill="url(#welcomeGlow)" />
      <Path
        d="M120 12 L128 65 L165 24 L145 71 L201 47 L158 83 L218 86 L158 96 L204 127 L148 110 L169 157 L131 119 L120 177 L109 119 L71 157 L92 110 L36 127 L82 96 L22 86 L82 83 L39 47 L95 71 L75 24 L112 65 Z"
        fill="#F6D991"
        opacity="0.12"
      />
      <Ellipse cx="120" cy="166" rx="76" ry="10" fill="#100D0A" opacity="0.65" />

      <Polygon
        points="44,91 61,42 178,42 196,91 178,101 61,101"
        fill="url(#chestRed)"
        stroke="#FFE28D"
        strokeWidth="4"
      />
      <Polygon
        points="62,82 76,54 164,54 178,82 164,91 76,91"
        fill="url(#chestInterior)"
        stroke="#D99A36"
        strokeWidth="2"
      />
      <Ellipse cx="82" cy="79" rx="17" ry="7" fill="url(#chestGold)" stroke="#8E551C" strokeWidth="2" />
      <Ellipse cx="111" cy="71" rx="18" ry="7" fill="url(#chestGold)" stroke="#8E551C" strokeWidth="2" />
      <Ellipse cx="140" cy="78" rx="18" ry="7" fill="url(#chestGold)" stroke="#8E551C" strokeWidth="2" />
      <Ellipse cx="158" cy="70" rx="14" ry="6" fill="url(#chestGold)" stroke="#8E551C" strokeWidth="2" />
      <Ellipse cx="97" cy="62" rx="14" ry="6" fill="url(#chestGold)" stroke="#8E551C" strokeWidth="2" />
      <Ellipse cx="131" cy="60" rx="14" ry="6" fill="url(#chestGold)" stroke="#8E551C" strokeWidth="2" />

      <Polygon
        points="35,88 205,88 196,153 44,153"
        fill="url(#chestRed)"
        stroke="#FFD66A"
        strokeWidth="4"
      />
      <Path d="M42 110 L199 110 M40 130 L197 130" stroke="#791A2B" strokeWidth="3" />
      <Rect x="54" y="88" width="17" height="65" rx="4" fill="url(#chestGold)" stroke="#FFF0A1" strokeWidth="2" />
      <Rect x="169" y="88" width="17" height="65" rx="4" fill="url(#chestGold)" stroke="#FFF0A1" strokeWidth="2" />
      <Rect x="32" y="84" width="176" height="14" rx="6" fill="url(#chestGold)" stroke="#FFF0A1" strokeWidth="2" />
      <Rect x="43" y="148" width="155" height="10" rx="4" fill="url(#chestGold)" stroke="#FFF0A1" strokeWidth="1.5" />
      <Rect x="99" y="101" width="42" height="38" rx="8" fill="url(#chestGold)" stroke="#FFF0A1" strokeWidth="2" />
      <Path
        d="M120 110 C115 110 112 114 112 118 C112 121 114 123 117 125 L117 131 L123 131 L123 125 C126 123 128 121 128 118 C128 114 125 110 120 110 Z"
        fill="#714017"
      />
      <Path d="M49 91 L49 145 M193 91 L193 145" stroke="#FFF2B0" strokeWidth="2" opacity="0.65" />
      <Path d="M16 87 L34 96 L23 108 L8 103" fill="none" stroke="#FFE08A" strokeWidth="5" strokeLinecap="round" />
      <Path d="M224 87 L206 96 L217 108 L232 103" fill="none" stroke="#FFE08A" strokeWidth="5" strokeLinecap="round" />
      <Polygon points="34,27 39,38 51,40 42,48 44,60 34,54 24,60 26,48 17,40 29,38" fill="#FFF2B1" />
      <Polygon points="207,34 211,43 221,45 213,52 215,62 207,57 198,62 200,52 192,45 202,43" fill="#FFE08A" />
    </Svg>
  );
}

export default function SignupWelcomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [cardScale] = useState(() => new Animated.Value(0.82));
  const [chestFloat] = useState(() => new Animated.Value(0));
  const canPlay = Boolean(session);

  useEffect(() => {
    const cardEntrance = Animated.spring(cardScale, {
      toValue: 1,
      damping: 13,
      stiffness: 150,
      mass: 0.8,
      useNativeDriver: true,
    });
    const chestAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(chestFloat, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(chestFloat, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );

    cardEntrance.start();
    chestAnimation.start();
    return () => {
      cardEntrance.stop();
      chestAnimation.stop();
    };
  }, [cardScale, chestFloat]);

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View
        className="flex-1 items-center justify-center px-5"
        style={{ backgroundColor: ArcadeTheme.background }}
      >
        <HomeThemeBackground />
        <View className="absolute inset-0 bg-[#05090D]/75" />
        <Animated.View
          className="w-full max-w-[390px] rounded-[30px] border-[3px] border-[#E6BD63] bg-[#182127] p-1.5 shadow-2xl shadow-[#E4A73D]"
          style={{ transform: [{ scale: cardScale }] }}
        >
          <View className="relative items-center overflow-hidden rounded-[24px] border border-[#F2D38A] bg-[#13212A] px-5 pb-5 pt-4">
            <View className="absolute -right-10 -top-12 h-36 w-36 rounded-full border-[14px] border-[#E9B84B]/10" />
            <View className="absolute -bottom-16 -left-12 h-40 w-40 rounded-full border-[14px] border-[#E9B84B]/10" />

            <View className="flex-row items-center rounded-full border border-[#D5A64E]/50 bg-[#342918] px-3 py-1.5">
              <Sparkles size={14} color="#FFE69B" strokeWidth={2.5} />
              <Text className="mx-2 text-[9px] font-black uppercase tracking-[1.7px] text-[#F6D991]">
                New Player Bonus
              </Text>
              <Sparkles size={14} color="#FFE69B" strokeWidth={2.5} />
            </View>

            <Animated.View
              className="mt-1 h-[174px] w-full max-w-[250px]"
              style={{
                transform: [
                  {
                    translateY: chestFloat.interpolate({
                      inputRange: [0, 1],
                      outputRange: [2, -5],
                    }),
                  },
                ],
              }}
            >
              <WelcomeChest />
            </Animated.View>

            <Text className="text-center text-[24px] font-black text-[#FFF0C8]">
              Tic Tac Toe Quest
            </Text>
            <Text className="mt-2 text-center text-[14px] font-semibold leading-5 text-[#E3E9E8]">
              Here’s a special welcome gift to kickstart your journey!
            </Text>

            <View className="mt-4 w-full flex-row items-center justify-center rounded-[20px] border-2 border-[#EAC46F] bg-[#071116] px-4 py-3 shadow-lg shadow-black">
              <View className="mr-4 h-[58px] w-[58px] items-center justify-center rounded-full border-[3px] border-[#FFF0A6] bg-[#D99C32] shadow-md shadow-[#E2A63E]">
                <Coins size={34} color="#FFF4C4" strokeWidth={2.5} />
              </View>
              <View>
                <Text className="text-[32px] font-black text-[#FFF0C8]">
                  +100
                </Text>
                <Text className="text-[17px] font-extrabold text-[#FFF0C8]">
                  Coins
                </Text>
              </View>
            </View>

            <View className="mt-4 flex-row items-center">
              <Sparkles size={17} color="#FFD56F" />
              <CheckCircle2
                size={21}
                color="#36D28B"
                strokeWidth={2.7}
                style={{ marginHorizontal: 8 }}
              />
              <Text className="text-[13px] font-extrabold text-[#36D28B]">
                Already added to your wallet!
              </Text>
              <Sparkles size={17} color="#FFD56F" />
            </View>

            {!canPlay && (
              <Text className="mt-3 text-center text-[11px] font-medium leading-4 text-[#C2CCCD]">
                Confirm your email to sign in and use your welcome coins.
              </Text>
            )}

            <View className="mt-5 w-full rounded-[18px] bg-[#98621C] pb-1.5">
              <Pressable
                onPress={() =>
                  router.replace(canPlay ? '/home' : '/auth/login')
                }
                accessibilityRole="button"
                className="h-[54px] flex-row items-center justify-center rounded-[18px] border-2 border-[#FFF0B4] bg-[#F0C45B] active:bg-[#DFAE43]"
              >
                <Text className="mr-2 text-[16px] font-black italic text-[#38220E]">
                  {canPlay ? 'Let’s Play!' : 'Continue to Sign In'}
                </Text>
                <ArrowRight size={20} color="#38220E" strokeWidth={2.8} />
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}
