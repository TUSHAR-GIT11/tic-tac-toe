import { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Bell, Coins, Gift, Plus, Settings, Trophy } from 'lucide-react-native';
import { ModeCardShine } from '@/components/ui/mode-card-shine';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import {
  getCurrentUser,
  getCurrentUserStats,
} from '@/services/api/auth-client';
import { getMyWalletActivity } from '@/services/wallet/wallet-service';
import { ArcadeTheme } from '@/constants/theme';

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
  const [playerName, setPlayerName] = useState<string | null>(null);
  const [playerAvatar, setPlayerAvatar] = useState<'avatar1' | 'avatar2'>('avatar1');
  const [playerWins, setPlayerWins] = useState<number | null>(null);
  const [coinBalance, setCoinBalance] = useState<number | null>(null);
  const [headerError, setHeaderError] = useState<string | null>(null);
  const [heroFloat] = useState(() => new Animated.Value(0));
  const [boardTiles] = useState(() =>
    Array.from({ length: 9 }, () => new Animated.Value(0))
  );
  const [winningLine] = useState(() => new Animated.Value(0));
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
    const boardAnimation = Animated.loop(
      Animated.sequence([
        Animated.parallel(
          boardTiles.map((animation) =>
            Animated.timing(animation, {
              toValue: 0,
              duration: 1,
              useNativeDriver: true,
            })
          )
        ),
        Animated.stagger(
          300,
          [0, 1, 4, 3, 8].map((index) =>
            Animated.spring(boardTiles[index], {
              toValue: 1,
              damping: 12,
              stiffness: 150,
              useNativeDriver: true,
            })
          )
        ),
        Animated.timing(winningLine, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.delay(900),
        Animated.timing(winningLine, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.parallel(
          boardTiles.map((animation) =>
            Animated.timing(animation, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            })
          )
        ),
        Animated.delay(250),
      ])
    );
    heroAnimation.start();
    entranceAnimation.start();
    boardAnimation.start();
    return () => {
      heroAnimation.stop();
      entranceAnimation.stop();
      boardAnimation.stop();
    };
  }, [boardTiles, heroFloat, modeEntrances, winningLine]);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      const loadHeaderData = async () => {
        const [userResult, statsResult, walletResult] = await Promise.allSettled([
          getCurrentUser(),
          getCurrentUserStats(),
          getMyWalletActivity(),
        ]);

        if (!isMounted) {
          return;
        }

        if (userResult.status === 'fulfilled') {
          setPlayerAvatar(userResult.value.avatarId);
          setPlayerName(
            userResult.value.username.trim() ||
              userResult.value.email.split('@')[0]?.trim() ||
              'Player'
          );
        }
        if (statsResult.status === 'fulfilled') {
          setPlayerWins(statsResult.value.wins);
        }
        if (walletResult.status === 'fulfilled') {
          setCoinBalance(walletResult.value.balance);
        }

        const firstFailedResult = [userResult, statsResult, walletResult].find(
          (result) => result.status === 'rejected'
        );
        if (firstFailedResult?.status === 'rejected') {
          setHeaderError(
            firstFailedResult.reason instanceof Error
              ? firstFailedResult.reason.message
              : 'Unable to load some player information.'
          );
        } else {
          setHeaderError(null);
        }
      };

      void loadHeaderData();

      return () => {
        isMounted = false;
      };
    }, [])
  );

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View className="flex-1" style={{ backgroundColor: ArcadeTheme.background }}>
        <HomeThemeBackground />
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
          >
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-5 pb-8 pt-5">
          <View className="absolute right-8 top-12 h-2 w-2 rounded-full bg-[#F6D991]" />

          <View className="mb-6">
            <View className="flex-row items-center">
              <Pressable
                onPress={() => router.push('/profile')}
                accessibilityRole="button"
                accessibilityLabel="Open profile"
                className="h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-[#CFA65A] bg-[#17202B] active:opacity-80"
              >
                <Image
                  source={
                    playerAvatar === 'avatar2'
                      ? require('../../assets/avatars/avatar2.webp')
                      : require('../../assets/avatars/avatar1.jpg')
                  }
                  className="h-full w-full rounded-full"
                  resizeMode="cover"
                  accessibilityLabel="Your profile avatar"
                />
              </Pressable>
              <Text
                className="ml-3 flex-1 text-[17px] font-extrabold text-[#F5EBD8]"
                numberOfLines={1}
              >
                {playerName ?? 'Player'}
              </Text>
              <View className="flex-row items-center">
                <Pressable
                  onPress={() => router.push('/rewards')}
                  accessibilityRole="button"
                  accessibilityLabel="Open Mystery Gift Box"
                  className="relative mx-1 h-9 w-9 items-center justify-center rounded-full border border-[#8F6C35] bg-[#211F1B]/95 shadow-sm shadow-black active:bg-[#332B1D]"
                >
                  <Gift size={19} color="#F6D991" strokeWidth={2.3} />
                  <View className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border border-[#211F1B] bg-[#D8463D]" />
                </Pressable>
                <View className="relative mx-1 h-9 w-9 items-center justify-center rounded-full border border-[#8F6C35] bg-[#211F1B]/95 shadow-sm shadow-black">
                  <Bell size={19} color="#F6D991" strokeWidth={2.3} />
                  <View className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border border-[#211F1B] bg-[#D8463D]" />
                </View>
                <Pressable
                  onPress={() => router.push('/settings')}
                  accessibilityRole="button"
                  accessibilityLabel="Open settings"
                  className="ml-1 h-9 w-9 items-center justify-center rounded-full border border-[#8F6C35] bg-[#211F1B]/95 shadow-sm shadow-black active:bg-[#332B1D]"
                >
                  <Settings
                    size={19}
                    color="#F6D991"
                    strokeWidth={2.3}
                  />
                </Pressable>
              </View>
            </View>

            <View className="mt-3 flex-row items-center">
              <View className="flex-row items-center rounded-full border border-[#78613A] bg-[#211F1B]/80 px-3 py-1.5">
                <Trophy size={16} color="#F6D991" />
                <Text className="ml-2 text-[12px] font-extrabold text-[#F6D991]">
                  {playerWins?.toLocaleString() ?? '—'} WINS
                </Text>
              </View>
              <View className="ml-auto flex-row items-center rounded-full border border-[#78613A] bg-[#211F1B]/80 py-1 pl-3 pr-1.5">
                <Coins size={16} color="#F6D991" />
                <Text className="ml-2 text-[13px] font-extrabold text-[#F5EBD8]">
                  {coinBalance?.toLocaleString() ?? '—'}
                </Text>
                <View className="ml-2 h-7 w-7 items-center justify-center rounded-full bg-[#CFA65A]">
                  <Plus size={16} color="#17140E" strokeWidth={3} />
                </View>
              </View>
            </View>

            {headerError && (
              <Text
                className="mt-1 text-[10px] font-medium text-[#E6B9A5]"
                numberOfLines={1}
              >
                {headerError}
              </Text>
            )}
          </View>

          <View className="relative mb-7 h-[150px]">
            <Animated.View
              className="absolute right-0 top-[12px]"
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
              <View className="h-[118px] w-[118px] -rotate-[7deg] flex-row flex-wrap content-center items-center justify-center gap-[3px] overflow-hidden rounded-[24px] border-2 border-[#F6D991] bg-[#26221B] p-[3px]">
                {['X', 'O', null, 'O', 'X', null, null, null, 'X'].map(
                  (mark, index) => {
                    const tileAnimation = boardTiles[index];

                    return (
                      <View
                        key={index}
                        className={`h-[32px] w-[32px] items-center justify-center rounded-[9px] border ${
                          mark === 'X'
                            ? 'border-[#D9AF62] bg-[#332A1B]'
                            : mark === 'O'
                              ? 'border-[#F6D991] bg-[#E6D3A5]'
                              : 'border-[#55472E] bg-[#29261F]'
                        }`}
                      >
                        {mark && (
                          <Animated.Text
                            className={`text-[18px] font-black ${
                              mark === 'X'
                                ? 'text-[#F6D991]'
                                : 'text-[#79551F]'
                            }`}
                            style={{
                              opacity: tileAnimation,
                              transform: [
                                {
                                  scale: tileAnimation.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.35, 1],
                                  }),
                                },
                              ],
                            }}
                          >
                            {mark}
                          </Animated.Text>
                        )}
                      </View>
                    );
                  }
                )}
                <Animated.View
                  className="absolute left-[9px] top-[57px] h-[3px] w-[100px] rounded-full bg-[#F6D991]"
                  style={{
                    opacity: winningLine,
                    shadowColor: '#F6D991',
                    shadowOpacity: 0.9,
                    shadowRadius: 8,
                    elevation: 7,
                    transform: [{ rotate: '45deg' }, { scaleX: winningLine }],
                  }}
                />
              </View>
            </Animated.View>

            <View className="absolute left-0 top-[20px] z-10 w-[53%]">
              <Text className="text-[21px] font-black leading-[23px] tracking-[-0.6px] text-[#F5EBD8]">
                TIC TAC
              </Text>
              <Text className="text-[21px] font-black leading-[23px] tracking-[-0.6px] text-[#F6D991]">
                SHOWDOWN
              </Text>
              <Text className="mt-2 text-[10px] font-medium leading-4 text-[#C6B895]">
                Watch the winning line take shape.
              </Text>
              <Animated.View
                className="mt-2 self-start flex-row items-center rounded-full border border-[#CFA65A]/50 bg-[#CFA65A]/10 px-2 py-1"
                style={{ opacity: winningLine }}
              >
                <View className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#F6D991]" />
                <Text className="text-[8px] font-extrabold uppercase tracking-[1px] text-[#F6D991]">
                  Diagonal win
                </Text>
              </Animated.View>
            </View>
          </View>

          <View className="mb-3 flex-row items-end justify-between">
            <View>
              <Text className="text-[19px] font-black tracking-[-0.4px] text-[#F5EBD8]">
                Choose your mode
              </Text>
              <Text className="mt-0.5 text-[12px] font-medium text-[#BBAE95]">
                Every match starts with one move.
              </Text>
            </View>
            <Text className="pb-0.5 text-[10px] font-extrabold tracking-[1.4px] text-[#CFA65A]">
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
                className="relative mb-3 h-[82px] flex-row items-center overflow-hidden rounded-[28px] border-2 border-[#D9AF62]/80 bg-[#2B2924]/35 px-3.5 shadow-lg shadow-black"
              >
                <ModeCardShine delay={900} />
                <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#D9AF62]" />
                <View className="mr-3.5 h-[52px] w-[52px] flex-row items-center justify-center rounded-[17px] border border-[#8F6C35] bg-[#2D2922]/40">
                  <Text className="text-[22px] font-black text-[#F6D991]">X</Text>
                  <Text className="ml-[-2px] mt-2 text-[20px] font-black text-[#B98A3F]">O</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-extrabold text-[#F5EBD8]">
                    Player vs Player
                  </Text>
                  <Text className="mt-1 text-[11px] font-medium text-[#BBAE95]">
                    Pass the phone. Settle it face to face.
                  </Text>
                </View>
                <ModeArrow color="#F6D991" />
              </Pressable>
            </Animated.View>

            <Animated.View
              style={{
                opacity: modeEntrances.ai,
                shadowColor: '#D9AF62',
                shadowOpacity: 0.48,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 0 },
                elevation: 8,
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
                className="relative mb-3 h-[82px] flex-row items-center overflow-hidden rounded-[28px] border-2 border-[#D9AF62]/80 bg-[#2B2924]/35 px-3.5 shadow-lg shadow-black"
              >
                <ModeCardShine delay={1800} />
                <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#D9AF62]" />
                <View className="mr-3.5 h-[52px] w-[52px] items-center justify-center rounded-[17px] border border-[#8F6C35] bg-[#2D2922]/40">
                  <View className="h-7 w-8 items-center justify-center rounded-[10px] border border-[#A77D37] bg-[#201D17]/40">
                    <View className="flex-row">
                      <View className="mr-2 h-1.5 w-1.5 rounded-full bg-[#F6D991]" />
                      <View className="h-1.5 w-1.5 rounded-full bg-[#F6D991]" />
                    </View>
                    <View className="mt-1 h-0.5 w-3 rounded-full bg-[#D9AF62]" />
                  </View>
                  <View className="absolute top-[7px] h-1 w-1 rounded-full bg-[#D9AF62]" />
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-extrabold text-[#F5EBD8]">
                    Player vs AI
                  </Text>
                  <Text className="mt-1 text-[11px] font-medium text-[#BBAE95]">
                    Test your tactics against the machine.
                  </Text>
                </View>
                <ModeArrow color="#F6D991" />
              </Pressable>
            </Animated.View>

            <Animated.View
              style={{
                opacity: modeEntrances.online,
                shadowColor: '#D9AF62',
                shadowOpacity: 0.48,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 0 },
                elevation: 8,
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
                className="relative h-[82px] flex-row items-center overflow-hidden rounded-[28px] border-2 border-[#D9AF62]/80 bg-[#2B2924]/35 px-3.5 shadow-lg shadow-black"
              >
                <ModeCardShine delay={2700} />
                <View className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#D9AF62]" />
                <View className="mr-3.5 h-[52px] w-[52px] items-center justify-center rounded-[17px] border border-[#8F6C35] bg-[#2D2922]/40">
                  <View className="h-7 w-7 items-center justify-center rounded-full border-2 border-[#D9AF62]">
                    <View className="h-3 w-3 rounded-full border border-[#D9AF62]" />
                    <View className="absolute h-[2px] w-7 rotate-[-42deg] bg-[#D9AF62]" />
                  </View>
                </View>
                <View className="flex-1">
                  <Text className="text-[15px] font-extrabold text-[#F5EBD8]">
                    Online Match
                  </Text>
                  <Text className="mt-1 text-[11px] font-medium text-[#BBAE95]">
                    Challenge a friend, wherever they are.
                  </Text>
                </View>
                <ModeArrow color="#F6D991" />
              </Pressable>
            </Animated.View>
          </View>

          <View className="mt-5 flex-row items-center justify-center">
            <View className="h-px flex-1 bg-[#CFA65A]/40" />
            <Text className="mx-3 text-[9px] font-bold uppercase tracking-[1.8px] text-[#F6D991]">
              Make your move
            </Text>
            <View className="h-px flex-1 bg-[#CFA65A]/40" />
          </View>
        </View>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}
