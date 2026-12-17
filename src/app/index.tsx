import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/auth-context';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';

const SPLASH_DURATION_MS = 1800;
const BOARD_MARKS = ['X', null, 'O', 'X', 'O', null, 'X', null, null];

export default function SplashScreen() {
  const router = useRouter();
  const { session, isLoading, authError } = useAuth();
  const [boardMotion] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const timeout = setTimeout(() => {
      router.replace(session ? '/home' : '/auth/signup');
    }, SPLASH_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [isLoading, router, session]);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(boardMotion, {
          toValue: 1,
          duration: 1250,
          useNativeDriver: true,
        }),
        Animated.timing(boardMotion, {
          toValue: 0,
          duration: 1250,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [boardMotion]);

  return (
    <SafeAreaView
      className="w-full flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View className="w-full flex-1 items-center justify-center overflow-hidden px-7">
        <HomeThemeBackground />
        <View
          className="absolute -right-28 -top-20 h-80 w-80 rounded-full border-[38px]"
          style={{ borderColor: ArcadeTheme.gold, opacity: 0.15 }}
        />
        <View
          className="absolute -bottom-28 -left-24 h-72 w-72 rounded-full border-[34px]"
          style={{ borderColor: ArcadeTheme.goldBright, opacity: 0.1 }}
        />
        <View
          className="absolute left-[13%] top-[18%] h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: ArcadeTheme.goldBright, opacity: 0.7 }}
        />
        <View
          className="absolute right-[16%] top-[29%] h-1 w-1 rounded-full"
          style={{ backgroundColor: ArcadeTheme.goldPale, opacity: 0.5 }}
        />

        <View className="mb-9 items-center">
          <View
            className="h-12 w-12 flex-row items-center justify-center rounded-[17px] border-2 shadow-lg shadow-black"
            style={{
              borderColor: ArcadeTheme.gold,
              backgroundColor: ArcadeTheme.surface,
            }}
          >
            <Text
              className="text-[20px] font-black"
              style={{ color: ArcadeTheme.goldBright }}
            >
              X
            </Text>
            <Text
              className="-ml-1 mt-2 text-[18px] font-black"
              style={{ color: ArcadeTheme.goldPale }}
            >
              O
            </Text>
          </View>
          <Text
            className="mt-3 text-[10px] font-bold uppercase tracking-[2.4px]"
            style={{ color: ArcadeTheme.gold }}
          >
            Think sharp. Play bold.
          </Text>
        </View>

        <View className="relative h-[286px] w-[286px] items-center justify-center">
          <View
            className="absolute h-[278px] w-[278px] rotate-[-8deg] rounded-[36px] border-2 shadow-2xl shadow-black"
            style={{
              borderColor: ArcadeTheme.border,
              backgroundColor: ArcadeTheme.surface,
            }}
          />
          <View
            className="absolute h-[262px] w-[262px] rotate-[5deg] rounded-[33px] border-2"
            style={{
              borderColor: ArcadeTheme.gold,
              backgroundColor: ArcadeTheme.surfaceRaised,
            }}
          />

          <Animated.View
            className="h-[250px] w-[250px] items-center justify-center rounded-[30px] border-[4px] p-[15px] shadow-2xl shadow-black"
            style={{
              borderColor: ArcadeTheme.border,
              backgroundColor: ArcadeTheme.surface,
              transform: [
                {
                  translateY: boardMotion.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -7],
                  }),
                },
                {
                  rotate: boardMotion.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['-2deg', '0deg'],
                  }),
                },
              ],
            }}
          >
            <View
              className="h-full w-full overflow-hidden rounded-[18px] border-[3px]"
              style={{
                borderColor: ArcadeTheme.goldDark,
                backgroundColor: ArcadeTheme.background,
              }}
            >
              <View className="h-full w-full flex-row flex-wrap">
                {BOARD_MARKS.map((mark, index) => (
                  <View
                    key={index}
                    className="h-1/3 w-1/3 items-center justify-center"
                    style={{
                      backgroundColor:
                        index === 4 ? ArcadeTheme.surfaceRaised : undefined,
                      borderRightWidth: index % 3 === 2 ? 0 : 2,
                      borderBottomWidth: index >= 6 ? 0 : 2,
                      borderColor: ArcadeTheme.border,
                    }}
                  >
                    {mark && (
                      <Text
                        className="text-[34px] font-black"
                        style={{
                          color:
                            mark === 'X'
                              ? ArcadeTheme.goldBright
                              : ArcadeTheme.goldPale,
                        }}
                      >
                        {mark}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            </View>
            <View
              className="absolute left-5 right-5 top-2 h-1 rounded-full"
              style={{ backgroundColor: ArcadeTheme.goldBright, opacity: 0.8 }}
            />
          </Animated.View>

          <View
            className="absolute -left-1 top-8 rotate-[-13deg] rounded-[17px] border-2 px-3 py-2 shadow-lg shadow-black"
            style={{
              borderColor: ArcadeTheme.border,
              backgroundColor: ArcadeTheme.surface,
            }}
          >
            <Text
              className="text-[23px] font-black"
              style={{ color: ArcadeTheme.goldBright }}
            >
              X
            </Text>
          </View>
          <View
            className="absolute -bottom-1 -right-1 rotate-[12deg] rounded-full border-2 p-2.5 shadow-lg shadow-black"
            style={{
              borderColor: ArcadeTheme.border,
              backgroundColor: ArcadeTheme.surface,
            }}
          >
            <View
              className="h-7 w-7 rounded-full border-[5px]"
              style={{ borderColor: ArcadeTheme.goldPale }}
            />
          </View>
        </View>

        <View className="mt-9 items-center">
          <Text
            className="text-center text-[24px] font-black tracking-[-0.5px]"
            style={{ color: ArcadeTheme.goldPale }}
          >
            One board.
            <Text style={{ color: ArcadeTheme.goldBright }}>
              {' '}
              Endless rematches.
            </Text>
          </Text>
          <Text
            className="mt-2 text-center text-[13px] font-medium"
            style={{ color: ArcadeTheme.goldMuted }}
          >
            Your next winning move starts here.
          </Text>

          {authError && (
            <Text
              className="mt-3 text-center text-xs"
              style={{ color: ArcadeTheme.goldBright }}
            >
              {authError}
            </Text>
          )}

          <View className="mt-7 flex-row items-center">
            <View
              className="h-px w-8"
              style={{ backgroundColor: ArcadeTheme.gold, opacity: 0.7 }}
            />
            <Text
              className="mx-3 text-[9px] font-extrabold uppercase tracking-[2px]"
              style={{ color: ArcadeTheme.goldBright }}
            >
              Make your move
            </Text>
            <View
              className="h-px w-8"
              style={{ backgroundColor: ArcadeTheme.gold, opacity: 0.7 }}
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
