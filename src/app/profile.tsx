import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Coins,
  Gamepad2,
  Mail,
  Pencil,
  Percent,
  Settings,
  Trophy,
} from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';
import { BackButton } from '@/components/ui/back-button';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ShareGameButton } from '@/components/ui/share-game-button';
import { ArcadeTheme } from '@/constants/theme';
import {
  getCurrentUserGameStats,
  type GameStats,
} from '@/services/game/game-stats-service';
import {
  getGameHistory,
  type MatchResult,
} from '@/services/game/game-history-service';
import { getCurrentUser } from '@/services/api/auth-client';
import {
  getMyWalletActivity,
} from '@/services/wallet/wallet-service';

type ProfileDetails = {
  username: string | null;
  email: string | null;
  avatarId: 'avatar1' | 'avatar2';
};

type StatLegendRowProps = {
  value: number | null;
  label: string;
  isLoading: boolean;
  color: string;
};

function StatLegendRow({
  value,
  label,
  isLoading,
  color,
}: StatLegendRowProps) {
  return (
    <View className="flex-row items-center py-1">
      <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      <Text className="ml-2.5 flex-1 text-[14px] font-medium text-[#BBAE95]">
        {label}
      </Text>
      {isLoading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text className="min-w-[22px] text-right text-[17px] font-bold" style={{ color }}>
          {value ?? '—'}
        </Text>
      )}
    </View>
  );
}

function WinRateDonut({
  games,
  wins,
  draws,
  losses,
  winRate,
  isLoading,
}: {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number | null;
  isLoading: boolean;
}) {
  const radius = 39;
  const circumference = 2 * Math.PI * radius;
  const segments = [
    { key: 'wins', value: wins, color: '#CFA65A' },
    { key: 'draws', value: draws, color: '#F6D991' },
    { key: 'losses', value: losses, color: '#A96C50' },
  ];
  let dashOffset = 0;

  return (
    <View className="h-[96px] w-[96px] items-center justify-center">
      <Svg width={96} height={96} viewBox="0 0 100 100">
        <Circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#403727"
          strokeWidth="9"
        />
        {games > 0 &&
          segments.map((segment) => {
            const segmentLength = (segment.value / games) * circumference;
            const currentOffset = dashOffset;
            dashOffset += segmentLength;

            if (segment.value <= 0) {
              return null;
            }

            return (
              <Circle
                key={segment.key}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="9"
                strokeDasharray={`${segmentLength} ${circumference}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 50 50)"
              />
            );
          })}
      </Svg>
      <View className="absolute items-center">
        <Text className="text-[20px] font-black leading-6 text-[#F5EBD8]">
          {isLoading || winRate === null ? '—' : `${winRate}%`}
        </Text>
        <Text className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.8px] text-[#BBAE95]">
          win rate
        </Text>
      </View>
    </View>
  );
}

function RecentForm({
  results,
  isLoading,
}: {
  results: MatchResult[];
  isLoading: boolean;
}) {
  const resultStyles: Record<
    MatchResult,
    { letter: string; background: string; foreground: string }
  > = {
    win: { letter: 'W', background: '#CFA65A', foreground: '#17140E' },
    draw: { letter: 'D', background: '#FFEBC2', foreground: '#302516' },
    loss: { letter: 'L', background: '#A96C50', foreground: '#17140E' },
  };

  return (
    <View className="mt-3 flex-row items-center justify-between border-t border-[#78613A]/70 pt-3">
      <View>
        <Text className="text-[13px] font-bold text-[#F5EBD8]">
          Recent form
        </Text>
        <Text className="mt-0.5 text-[10px] font-medium text-[#BBAE95]">
          Last five matches
        </Text>
      </View>
      <View className="flex-row">
        {Array.from({ length: 5 }, (_, index) => {
          const result = results[index];
          const style = result ? resultStyles[result] : null;

          return (
            <View
              key={index}
              className={`ml-1.5 h-[25px] w-[25px] items-center justify-center rounded-[6px] ${
                style
                  ? ''
                  : 'border border-[#78613A] bg-[#29251C]'
              }`}
              style={
                style
                  ? { backgroundColor: style.background }
                  : undefined
              }
            >
              <Text
                className="text-[12px] font-black"
                style={{
                  color: style?.foreground ?? '#938373',
                }}
              >
                {isLoading ? '·' : style?.letter ?? '—'}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileDetails | null>(null);
  const [gameStats, setGameStats] = useState<GameStats | null>(null);
  const [recentResults, setRecentResults] = useState<MatchResult[]>([]);
  const [profileDataRefreshKey, setProfileDataRefreshKey] = useState(0);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [walletStatus, setWalletStatus] = useState<
    'loading' | 'ready' | 'empty' | 'error'
  >('loading');
  const [walletErrorMessage, setWalletErrorMessage] = useState<string | null>(
    null
  );
  const walletRequestId = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [isRecentLoading, setIsRecentLoading] = useState(true);
  const [isStatsExpanded, setIsStatsExpanded] = useState(false);
  const [statsErrorMessage, setStatsErrorMessage] = useState<string | null>(null);
  const [recentErrorMessage, setRecentErrorMessage] = useState<string | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchWalletBalance = useCallback(async () => {
    const requestId = ++walletRequestId.current;
    setWalletStatus('loading');
    setWalletErrorMessage(null);

    try {
      const { balance } = await getMyWalletActivity();

      if (requestId !== walletRequestId.current) {
        return;
      }

      if (balance === null) {
        setWalletBalance(null);
        setWalletStatus('empty');
        return;
      }

      setWalletBalance(balance);
      setWalletStatus('ready');
    } catch (error) {
      if (requestId !== walletRequestId.current) {
        return;
      }

      setWalletErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load your wallet. Please try again.'
      );
      setWalletStatus('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchWalletBalance();

      return () => {
        walletRequestId.current += 1;
      };
    }, [fetchWalletBalance])
  );

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      const loadProfile = async () => {
        try {
          const user = await getCurrentUser();

          if (isMounted) {
            setProfile({
              username: user.username || null,
              email: user.email || null,
              avatarId: user.avatarId,
            });
            setErrorMessage(null);
          }
        } catch (error) {
          if (isMounted) {
            setErrorMessage(
              error instanceof Error
                ? error.message
                : 'Unable to load your profile. Please try again.'
            );
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      };

      void loadProfile();

      return () => {
        isMounted = false;
      };
    }, [])
  );

  useEffect(() => {
    let isMounted = true;

    getCurrentUserGameStats()
      .then((stats) => {
        if (isMounted) {
          setGameStats(stats);
          setStatsErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setStatsErrorMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load game statistics. Please try again.'
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsStatsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [profileDataRefreshKey]);

  useEffect(() => {
    let isMounted = true;

    getGameHistory()
      .then((matches) => {
        if (isMounted) {
          setRecentResults(matches.slice(0, 5).map((match) => match.result));
          setRecentErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setRecentErrorMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load your recent results. Please try again.'
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsRecentLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [profileDataRefreshKey]);

  const retryProfileData = () => {
    setIsStatsLoading(true);
    setIsRecentLoading(true);
    setStatsErrorMessage(null);
    setRecentErrorMessage(null);
    setProfileDataRefreshKey((key) => key + 1);
  };

  const winRate =
    gameStats && gameStats.games > 0
      ? Math.round((gameStats.wins / gameStats.games) * 100)
      : null;

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View
        className="flex-1 overflow-hidden"
        style={{ backgroundColor: ArcadeTheme.background }}
      >
        <HomeThemeBackground />
        <View className="relative flex-1 pt-3">
          <View className="h-[42px] flex-row items-center justify-between px-4">
            <View className="w-[84px]">
              <BackButton
                onPress={() => router.back()}
                accessibilityLabel="Go back"
                compact
              />
            </View>
            <Text className="text-[22px] font-black tracking-[-0.4px] text-[#F5EBD8]">
              My Profile
            </Text>
            <View className="w-[84px] flex-row items-center justify-end">
              <ShareGameButton />
            </View>
          </View>

          <View className="h-[144px] items-center pt-1">
            <View className="h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-[#F6D991] bg-[#211F1B] shadow-lg shadow-black">
              {isLoading ? (
                <ActivityIndicator size="small" color="#F6D991" />
              ) : (
                <Image
                  source={
                    profile?.avatarId === 'avatar2'
                      ? require('../../assets/avatars/avatar2.webp')
                      : require('../../assets/avatars/avatar1.jpg')
                  }
                  className="h-full w-full rounded-full"
                  resizeMode="cover"
                  accessibilityLabel={`${profile?.avatarId ?? 'avatar1'} profile picture`}
                />
              )}
              <Pressable
                onPress={() => router.push('/edit-profile')}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                className="absolute -bottom-1 -right-1 h-[26px] w-[26px] items-center justify-center rounded-full border border-[#130F0A] bg-[#CFA65A] active:bg-[#B98A3F]"
              >
                <Pencil size={13} color="#17140E" strokeWidth={2.4} />
              </Pressable>
            </View>
            <Text
              numberOfLines={1}
              className="mt-1 text-[20px] font-black leading-6 text-[#F5EBD8]"
            >
              {isLoading
                ? 'Loading profile'
                : profile?.username ?? 'Choose a display name'}
            </Text>
            <View className="mt-0.5 flex-row items-center">
              <Mail size={12} color="#CFA65A" strokeWidth={2} />
              <Text
                numberOfLines={1}
                className="ml-1.5 text-[12px] font-medium text-[#BBAE95]"
              >
                {profile?.email ?? 'Email not available'}
              </Text>
            </View>
          </View>

          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: 16,
            }}
          >
            {errorMessage && (
              <View className="mb-3 rounded-[16px] border border-[#8A5E43] bg-[#2D2218] px-4 py-3">
                <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                  {errorMessage}
                </Text>
              </View>
            )}

            <View className="mb-3 flex-row gap-2.5">
              <View className="flex-1 items-center rounded-[20px] border border-[#78613A] bg-[#211F1B]/95 px-2 py-3">
                <Gamepad2 size={21} color="#F6D991" strokeWidth={2.2} />
                <Text className="mt-1 text-[21px] font-black text-[#F5EBD8]">
                  {isStatsLoading ? '—' : gameStats?.games ?? 0}
                </Text>
                <Text className="text-[11px] font-semibold text-[#BBAE95]">
                  Matches
                </Text>
              </View>
              <View className="flex-1 items-center rounded-[20px] border border-[#78613A] bg-[#211F1B]/95 px-2 py-3">
                <Percent size={21} color="#F6D991" strokeWidth={2.2} />
                <Text className="mt-1 text-[21px] font-black text-[#F5EBD8]">
                  {isStatsLoading ? '—' : `${winRate ?? 0}%`}
                </Text>
                <Text className="text-[11px] font-semibold text-[#BBAE95]">
                  Win Rate
                </Text>
              </View>
              <View className="flex-1 items-center rounded-[20px] border border-[#78613A] bg-[#211F1B]/95 px-2 py-3">
                <Trophy size={21} color="#F6D991" strokeWidth={2.2} />
                <Text className="mt-1 text-[21px] font-black text-[#F5EBD8]">
                  {isStatsLoading ? '—' : gameStats?.wins ?? 0}
                </Text>
                <Text className="text-[11px] font-semibold text-[#BBAE95]">
                  Wins
                </Text>
              </View>
            </View>

            <View
              key="match-record-stats"
              className="mb-3 overflow-hidden rounded-[24px] border border-[#78613A] bg-[#211F1B]/95"
            >
              <Pressable
                onPress={() => setIsStatsExpanded((expanded) => !expanded)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isStatsExpanded }}
                className="min-h-[68px] flex-row items-center px-4 py-3 active:bg-[#2D2922]"
              >
                <BarChart3 size={24} color="#F6D991" strokeWidth={2.2} />
                <View className="ml-3 flex-1">
                  <Text className="text-[17px] font-extrabold text-[#F5EBD8]">
                    Statistics
                  </Text>
                </View>
                {isStatsExpanded ? (
                  <ChevronUp size={21} color="#F6D991" />
                ) : (
                  <ChevronDown size={21} color="#F6D991" />
                )}
              </Pressable>
              {isStatsExpanded && (
                <View className="border-t border-[#78613A]/70 px-4 pb-4 pt-3">
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-[11px] font-extrabold uppercase tracking-[1.2px] text-[#CFA65A]">
                      Match Record
                    </Text>
                    <Text className="text-[10px] font-medium text-[#BBAE95]">
                      {isStatsLoading ? '—' : gameStats?.games ?? 0} matches played
                    </Text>
                  </View>
                  <View className="flex-row items-center">
                    <View className="flex-1 items-center border-r border-[#78613A]/70 pr-2">
                      <WinRateDonut
                        games={gameStats?.games ?? 0}
                        wins={gameStats?.wins ?? 0}
                        draws={gameStats?.draws ?? 0}
                        losses={gameStats?.losses ?? 0}
                        winRate={winRate}
                        isLoading={isStatsLoading}
                      />
                    </View>
                    <View className="ml-3 flex-1">
                      <StatLegendRow
                        value={gameStats?.wins ?? null}
                        label="Wins"
                        isLoading={isStatsLoading}
                        color="#CFA65A"
                      />
                      <StatLegendRow
                        value={gameStats?.draws ?? null}
                        label="Draws"
                        isLoading={isStatsLoading}
                        color="#F6D991"
                      />
                      <StatLegendRow
                        value={gameStats?.losses ?? null}
                        label="Losses"
                        isLoading={isStatsLoading}
                        color="#A96C50"
                      />
                    </View>
                  </View>
                  <RecentForm
                    results={recentResults}
                    isLoading={isRecentLoading}
                  />
                  {recentErrorMessage && (
                    <View className="mt-2 flex-row items-center justify-between">
                      <Text className="flex-1 text-[10px] font-medium text-[#BBAE95]">
                        Recent form could not be loaded.
                      </Text>
                      <Pressable
                        onPress={retryProfileData}
                        accessibilityRole="button"
                        className="ml-2"
                      >
                        <Text className="text-[10px] font-extrabold text-[#F6D991]">
                          Retry
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </View>

            <Pressable
              key="coin-wallet"
              accessibilityRole="button"
              accessibilityLabel="Open wallet activity"
              onPress={() => router.push('/wallet-activity')}
              className="relative mb-3 overflow-hidden rounded-[24px] border border-[#8F6C35] bg-[#211F1B]/95 px-4 py-4 shadow-md shadow-black active:bg-[#2D2922]"
            >
              <View className="absolute -right-8 -top-9 h-28 w-28 rounded-full border-[12px] border-[#CFA65A]/15" />
              <View className="flex-row items-center">
                <View className="flex-1">
                  <Text className="text-[10px] font-extrabold uppercase tracking-[1.6px] text-[#CFA65A]">
                    My Wallet
                  </Text>
                  <View className="mt-1 flex-row items-baseline">
                    {walletStatus === 'loading' ? (
                      <ActivityIndicator size="small" color="#F6D991" />
                    ) : (
                      <Text
                        className="text-[30px] font-black leading-9 text-[#F5EBD8]"
                        accessibilityLabel={`${walletBalance ?? 0} coins`}
                      >
                        {walletBalance?.toLocaleString() ?? '—'}
                      </Text>
                    )}
                    <Text className="ml-2 text-[13px] font-bold text-[#F6D991]">
                      Coins
                    </Text>
                  </View>
                </View>
                <ChevronRight size={21} color="#F6D991" />
              </View>
            </Pressable>
            {walletStatus === 'error' && (
              <View className="mb-3 flex-row items-center justify-between rounded-xl border border-[#8A5E43] bg-[#2D2218] px-3 py-2">
                <Text className="mr-3 flex-1 text-[11px] text-[#F3D2C0]">
                  {walletErrorMessage ?? 'Unable to load your wallet.'}
                </Text>
                <Pressable
                  onPress={() => void fetchWalletBalance()}
                  accessibilityRole="button"
                  className="rounded-full border border-[#CFA65A] px-3 py-1"
                >
                  <Text className="text-[11px] font-extrabold text-[#F6D991]">
                    Retry
                  </Text>
                </Pressable>
              </View>
            )}

            <Pressable
              key="coin-activity"
              onPress={() => router.push('/wallet-activity')}
              accessibilityRole="button"
              accessibilityLabel="Open recent coin activity"
              className="mb-4 min-h-[68px] flex-row items-center rounded-[24px] border border-[#78613A] bg-[#211F1B]/95 px-4 py-3 active:bg-[#2D2922]"
            >
              <Coins size={23} color="#F6D991" strokeWidth={2.2} />
              <View className="ml-3 flex-1">
                <Text className="text-[16px] font-extrabold text-[#F5EBD8]">
                  Recent Coin Activity
                </Text>
              </View>
              <ChevronRight size={21} color="#F6D991" />
            </Pressable>

            {statsErrorMessage && (
              <View
                key="stats-error"
                className="mt-3 rounded-[16px] border border-[#8A5E43] bg-[#2D2218] px-4 py-3"
              >
                <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                  {statsErrorMessage}
                </Text>
                <Pressable
                  onPress={retryProfileData}
                  accessibilityRole="button"
                  className="mt-2 self-start"
                >
                  <Text className="text-[13px] font-bold text-[#F6D991]">
                    Retry profile stats
                  </Text>
                </Pressable>
              </View>
            )}

            <Pressable
              key="game-history-action"
              onPress={() => router.push('/history')}
              accessibilityRole="button"
              className="mb-3 min-h-[62px] flex-row items-center rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 px-4 active:bg-[#2D2922]"
            >
              <Gamepad2 size={22} color="#F6D991" strokeWidth={2.1} />
              <Text className="ml-3 flex-1 text-[15px] font-extrabold text-[#F5EBD8]">
                Game History
              </Text>
              <ChevronRight size={19} color="#F6D991" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              className="mb-4 min-h-[68px] flex-row items-center rounded-[24px] border border-[#78613A] bg-[#211F1B]/95 px-4 py-3 active:bg-[#2D2922]"
            >
              <Settings size={23} color="#F6D991" strokeWidth={2.2} />
              <Text className="ml-3 flex-1 text-[17px] font-extrabold text-[#F5EBD8]">
                Settings
              </Text>
              <ChevronRight size={19} color="#F6D991" />
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}
