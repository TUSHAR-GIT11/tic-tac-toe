import { useEffect, useState } from 'react';
import {
  Animated,
  ImageBackground,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ModeCardShine } from '@/components/ui/mode-card-shine';
import { getCurrentUser } from '@/services/api/auth-client';

function ModeArrow({ color }: { color: string }) {
  return (
    <View className="ml-2 h-7 w-7 items-center justify-center">
      <View
        className="absolute left-1 h-[4px] w-[15px] rounded-full"
        style={{ backgroundColor: color }}
      />
      <View
        className="absolute right-1 top-[8px] h-[4px] w-[12px] rotate-45 rounded-full"
        style={{ backgroundColor: color }}
      />
      <View
        className="absolute bottom-[8px] right-1 h-[4px] w-[12px] -rotate-45 rounded-full"
        style={{ backgroundColor: color }}
      />
    </View>
  );
}

export default function HomeDashboardScreen() {
  const router = useRouter();
  const [greetingName, setGreetingName] = useState<string | null>(null);
  const [greetingError, setGreetingError] = useState<string | null>(null);
  const [heroFloat] = useState(() => new Animated.Value(0));
  const [modeEntrances] = useState(() => ({
    local: new Animated.Value(0),
    ai: new Animated.Value(0),
    online: new Animated.Value(0),
  }));
  useEffect(() => {
    const heroAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(heroFloat, {
          toValue: 0,
          duration: 1400,
          useNativeDriver: true,
        }),
      ])
    );
    const entranceAnimation = Animated.stagger(
      120,
      Object.values(modeEntrances).map((animation) =>
        Animated.spring(animation, {
          toValue: 1,
          damping: 16,
          stiffness: 120,
          useNativeDriver: true,
        })
      )
    );
    heroAnimation.start();
    entranceAnimation.start();
    return () => {
      heroAnimation.stop();
      entranceAnimation.stop();
    };
  }, [heroFloat, modeEntrances]);

  useEffect(() => {
    let isMounted = true;

    const loadGreetingName = async () => {
      try {
        const user = await getCurrentUser();

        if (!isMounted) {
          return;
        }

        setGreetingName(
          user.username.trim() || user.email.split('@')[0]?.trim() || 'there'
        );
      } catch (error) {
        if (isMounted) {
          setGreetingError(
            error instanceof Error
              ? error.message
              : 'Unable to load your name.'
          );
        }
      }
    };

    void loadGreetingName();

    return () => {
      isMounted = false;
    };
  }, [router]);

  return (
    <SafeAreaView className="flex-1 bg-[#4A2C1C]" edges={['top', 'bottom']}>
      <ImageBackground
        source={require('../../assets/images/login-wood-background.jpg')}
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
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-5 pb-8 pt-5">
          <View className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[42px] border-[#6C422B]/50" />
          <View className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full border-[36px] border-[#8B5030]/40" />
          <View className="absolute right-8 top-12 h-2 w-2 rounded-full bg-[#FFE2A3]" />

          <View className="mb-6 flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-[10px] font-extrabold uppercase tracking-[2px] text-[#FFE2A3]">
                Ready when you are
              </Text>
              <Text className="mt-1 text-[26px] font-black tracking-[-0.8px] text-[#FFF1CE]">
                Hi, {greetingName ?? 'there'} <Text>👋</Text>
              </Text>
              <Text
                className="mt-1 text-[13px] font-medium leading-5 text-[#DEC49A]"
                numberOfLines={2}
              >
                {greetingError ?? 'What kind of match are you in the mood for?'}
              </Text>
            </View>

            <Pressable
              onPress={() => router.push('/profile')}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              className="h-[54px] w-[54px] items-center justify-center rounded-[19px] border-2 border-[#4A2A18] bg-[#F3DEB2] shadow-lg shadow-[#2A160D]"
            >
              <Text className="text-[20px] font-black text-[#8B5030]">
                {(greetingName?.[0] ?? 'P').toUpperCase()}
              </Text>
              <View className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full border-2 border-[#F3DEB2] bg-[#5A7A43]" />
            </Pressable>
          </View>

          <View className="relative mb-7 h-[190px] overflow-hidden rounded-[28px] border-[3px] border-[#4A2A18] bg-[#9B5C32] px-5 py-5 shadow-xl shadow-[#2A160D]">
            <View className="absolute -right-12 -top-14 h-48 w-48 rounded-full border-[25px] border-[#C98A55]/50" />
            <View className="absolute bottom-[-38px] right-[54px] h-[112px] w-[112px] rotate-[18deg] rounded-[25px] border border-[#60381F] bg-[#7A472C]" />
            <View className="absolute right-[28px] top-[34px] h-[118px] w-[118px] rotate-[7deg] rounded-[25px] border border-[#60381F] bg-[#84502F] shadow-xl shadow-[#4A2A18]" />
            <Animated.View
              className="absolute right-[36px] top-[31px]"
              style={{
                transform: [
                  {
                    translateY: heroFloat.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -6],
                    }),
                  },
                ],
              }}
            >
              <View className="h-[118px] w-[118px] -rotate-[7deg] flex-row flex-wrap content-center items-center justify-center gap-[3px] overflow-hidden rounded-[24px] border-2 border-[#FFE2A3] bg-[#F3DEB2] p-[3px]">
                {[
                  null,
                  'O',
                  'X',
                  'X',
                  null,
                  'O',
                  'O',
                  'X',
                  null,
                ].map((mark, index) => (
                  <View
                    key={index}
                    className={`h-[32px] w-[32px] items-center justify-center rounded-[9px] border ${
                      mark === 'X'
                        ? 'border-[#BE7B3F] bg-[#FFF1CE]'
                        : mark === 'O'
                          ? 'border-[#77915B] bg-[#E6EBCF]'
                          : 'border-[#C79A61] bg-[#F3DEB2]'
                    }`}
                  >
                    {mark && (
                      <Text
                        className={`text-[18px] font-black ${
                          mark === 'X' ? 'text-[#A23B27]' : 'text-[#5A7A43]'
                        }`}
                      >
                        {mark}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            </Animated.View>

            <View className="relative z-10 w-[57%]">
              <Text className="text-[25px] font-black leading-[28px] tracking-[-0.8px] text-[#FFF1CE]">
                Think.
              </Text>
              <Text className="text-[25px] font-black leading-[28px] tracking-[-0.8px] text-[#F2D7A3]">
                Place. Win.
              </Text>
              <Text className="mt-2 text-[11px] font-medium leading-4 text-[#F3DEB2]">
                Your next match starts here.
              </Text>
            </View>
            <View className="absolute bottom-0 left-5 right-5 h-px bg-[#C98A55]" />
          </View>

          <View className="mb-3 flex-row items-end justify-between">
            <View>
              <Text className="text-[19px] font-black tracking-[-0.4px] text-[#FFF1CE]">
                Choose your mode
              </Text>
              <Text className="mt-0.5 text-[12px] font-medium text-[#DEC49A]">
                Every match starts with one move.
              </Text>
            </View>
            <Text className="pb-0.5 text-[10px] font-extrabold tracking-[1.4px] text-[#F2D7A3]">
              03 MODES
            </Text>
          </View>

          <View>
            <Animated.View
              style={{
                opacity: modeEntrances.local,
                transform: [
                  {
                    translateY: modeEntrances.local.interpolate({
                      inputRange: [0, 1],
                      outputRange: [18, 0],
                    }),
                  },
                ],
              }}
            >
              <Pressable
                onPress={() => router.push('/game/local')}
                accessibilityRole="button"
                className="relative mb-3 h-[82px] flex-row items-center overflow-hidden rounded-[22px] border-2 border-[#4A2A18] bg-[#F3DEB2] px-3.5"
              >
                <ModeCardShine delay={900} />
                <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#A23B27]" />
                <View className="mr-3.5 h-[52px] w-[52px] flex-row items-center justify-center rounded-[17px] border-2 border-[#C79A61] bg-[#FFF7DF]">
                  <Text className="text-[22px] font-black text-[#A23B27]">X</Text>
                  <Text className="ml-[-2px] mt-2 text-[20px] font-black text-[#5A7A43]">O</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-extrabold text-[#412718]">
                    Player vs Player
                  </Text>
                  <Text className="mt-1 text-[11px] font-medium text-[#8B6A49]">
                    Pass the phone. Settle it face to face.
                  </Text>
                </View>
                <ModeArrow color="#8B5030" />
              </Pressable>
            </Animated.View>

            <Animated.View
              style={{
                opacity: modeEntrances.ai,
                transform: [
                  {
                    translateY: modeEntrances.ai.interpolate({
                      inputRange: [0, 1],
                      outputRange: [18, 0],
                    }),
                  },
                ],
              }}
            >
              <Pressable
                onPress={() => router.push('/game/ai')}
                accessibilityRole="button"
                className="relative mb-3 h-[82px] flex-row items-center overflow-hidden rounded-[22px] border-2 border-[#4A2A18] bg-[#F3DEB2] px-3.5"
              >
                <ModeCardShine delay={1800} />
                <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#5A7A43]" />
                <View className="mr-3.5 h-[52px] w-[52px] items-center justify-center rounded-[17px] border-2 border-[#C79A61] bg-[#FFF7DF]">
                  <View className="h-7 w-8 items-center justify-center rounded-[10px] border border-[#77915B] bg-[#E6EBCF]">
                    <View className="flex-row">
                      <View className="mr-2 h-1.5 w-1.5 rounded-full bg-[#486235]" />
                      <View className="h-1.5 w-1.5 rounded-full bg-[#486235]" />
                    </View>
                    <View className="mt-1 h-0.5 w-3 rounded-full bg-[#5A7A43]" />
                  </View>
                  <View className="absolute top-[7px] h-1 w-1 rounded-full bg-[#5A7A43]" />
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-extrabold text-[#412718]">
                    Player vs AI
                  </Text>
                  <Text className="mt-1 text-[11px] font-medium text-[#8B6A49]">
                    Test your tactics against the machine.
                  </Text>
                </View>
                <ModeArrow color="#5A7A43" />
              </Pressable>
            </Animated.View>

            <Animated.View
              style={{
                opacity: modeEntrances.online,
                transform: [
                  {
                    translateY: modeEntrances.online.interpolate({
                      inputRange: [0, 1],
                      outputRange: [18, 0],
                    }),
                  },
                ],
              }}
            >
              <Pressable
                onPress={() => router.push('/game/online')}
                accessibilityRole="button"
                className="relative h-[82px] flex-row items-center overflow-hidden rounded-[22px] border-2 border-[#4A2A18] bg-[#F3DEB2] px-3.5"
              >
                <ModeCardShine delay={2700} />
                <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#8B5030]" />
                <View className="mr-3.5 h-[52px] w-[52px] items-center justify-center rounded-[17px] border-2 border-[#C79A61] bg-[#FFF7DF]">
                  <View className="h-7 w-7 items-center justify-center rounded-full border-2 border-[#8B5030]">
                    <View className="h-3 w-3 rounded-full border border-[#8B5030]" />
                    <View className="absolute h-[2px] w-7 rotate-[-42deg] bg-[#8B5030]" />
                  </View>
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-extrabold text-[#412718]">
                    Online Match
                  </Text>
                  <Text className="mt-1 text-[11px] font-medium text-[#8B6A49]">
                    Challenge a friend, wherever they are.
                  </Text>
                </View>
                <ModeArrow color="#8B5030" />
              </Pressable>
            </Animated.View>
          </View>

          <View className="mt-5 flex-row items-center justify-center">
            <View className="h-px flex-1 bg-[#C98A55]/70" />
            <Text className="mx-3 text-[9px] font-bold uppercase tracking-[1.8px] text-[#FFE2A3]">
              Make your move
            </Text>
            <View className="h-px flex-1 bg-[#C98A55]/70" />
          </View>
        </View>
          </ScrollView>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}
