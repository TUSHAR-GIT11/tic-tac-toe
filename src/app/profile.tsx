import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  History,
  LogOut,
  Mail,
  Pencil,
  Trophy,
} from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';
import { BackButton } from '@/components/ui/back-button';
import {
  getCurrentUserGameStats,
  type GameStats,
} from '@/services/game/game-stats-service';
import {
  getGameHistory,
  type MatchResult,
} from '@/services/game/game-history-service';
import {
  getCurrentUser,
  signOut,
  updateCurrentUsername,
} from '@/services/api/auth-client';

type ProfileDetails = {
  username: string | null;
  email: string | null;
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
      <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      <Text className="ml-2.5 flex-1 text-[12px] font-semibold text-[#FFF1CE]">
        {label}
      </Text>
      {isLoading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text className="min-w-[24px] text-right text-[19px] font-black" style={{ color }}>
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
  const radius = 37;
  const circumference = 2 * Math.PI * radius;
  const segments = [
    { key: 'wins', value: wins, color: '#A6B77A' },
    { key: 'draws', value: draws, color: '#E3C47C' },
    { key: 'losses', value: losses, color: '#C77864' },
  ];
  let dashOffset = 0;

  return (
    <View className="h-[112px] w-[112px] items-center justify-center">
      <Svg width={112} height={112} viewBox="0 0 100 100">
        <Circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#4A2A18"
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
        <Text className="text-[22px] font-black leading-6 text-[#FFF1CE]">
          {isLoading || winRate === null ? '—' : `${winRate}%`}
        </Text>
        <Text className="mt-0.5 text-[8px] font-extrabold uppercase tracking-[1.4px] text-[#DEC49A]">
          Win rate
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
    win: { letter: 'W', background: '#A6B77A', foreground: '#304220' },
    draw: { letter: 'D', background: '#E3C47C', foreground: '#563919' },
    loss: { letter: 'L', background: '#C77864', foreground: '#4C2018' },
  };

  return (
    <View className="mt-3 flex-row items-center justify-between border-t border-[#C98A55]/50 pt-3">
      <Text className="text-[10px] font-semibold text-[#DEC49A]">
        Recent form
      </Text>
      <View className="flex-row">
        {Array.from({ length: 5 }, (_, index) => {
          const result = results[index];
          const style = result ? resultStyles[result] : null;

          return (
            <View
              key={index}
              className={`ml-1.5 h-[27px] w-[27px] items-center justify-center rounded-[9px] ${
                style
                  ? ''
                  : 'border border-[#C98A55]/60 bg-[#5A341D]'
              }`}
              style={
                style
                  ? { backgroundColor: style.background }
                  : undefined
              }
            >
              <Text
                className="text-[11px] font-black"
                style={{
                  color: style?.foreground ?? '#DEC49A',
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

type ProfileActionRowProps = {
  label: string;
  detail: string;
  icon: ReactNode;
  onPress: () => void;
};

function ProfileActionRow({
  label,
  detail,
  icon,
  onPress,
}: ProfileActionRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="mb-2 flex-row items-center rounded-[18px] border border-[#C79A61]/70 bg-[#F3DEB2] px-3.5 py-3 active:bg-[#E5C58D]"
    >
      <View className="mr-3.5 h-11 w-11 items-center justify-center rounded-[14px] border border-[#C79A61]/70 bg-[#FFF7DF]">
        {icon}
      </View>
      <View className="flex-1">
        <Text className="text-[14px] font-extrabold text-[#412718]">{label}</Text>
        <Text className="mt-0.5 text-[11px] font-medium text-[#8B6A49]">
          {detail}
        </Text>
      </View>
      <ChevronRight size={19} color="#8B5030" strokeWidth={2.2} />
    </Pressable>
  );
}

function SectionTitle({
  title,
  detail,
}: {
  title: string;
  detail?: string;
}) {
  return (
    <View className="mb-3 mt-6 flex-row items-end justify-between">
      <Text className="text-[17px] font-black text-[#FFF1CE]">{title}</Text>
      {detail && (
        <Text className="text-[11px] font-semibold text-[#DEC49A]">
          {detail}
        </Text>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileDetails | null>(null);
  const [gameStats, setGameStats] = useState<GameStats | null>(null);
  const [recentResults, setRecentResults] = useState<MatchResult[]>([]);
  const [profileDataRefreshKey, setProfileDataRefreshKey] = useState(0);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [usernameDraft, setUsernameDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [isRecentLoading, setIsRecentLoading] = useState(true);
  const [statsErrorMessage, setStatsErrorMessage] = useState<string | null>(null);
  const [recentErrorMessage, setRecentErrorMessage] = useState<string | null>(
    null
  );
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        const user = await getCurrentUser();

        if (!isMounted) {
          return;
        }

        setProfile({
          username: user.username || null,
          email: user.email || null,
        });
        setProfileUserId(user.id);
        setUsernameDraft(user.username || '');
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
  }, []);

  const retryProfileData = () => {
    setIsStatsLoading(true);
    setIsRecentLoading(true);
    setStatsErrorMessage(null);
    setRecentErrorMessage(null);
    setProfileDataRefreshKey((key) => key + 1);
  };

  const handleSaveUsername = async () => {
    const username = usernameDraft.trim();
    setErrorMessage(null);

    if (!username) {
      setErrorMessage('Please enter a username.');
      return;
    }

    if (!profileUserId) {
      setErrorMessage('Your profile could not be identified. Please try again.');
      return;
    }

    setIsSavingUsername(true);

    try {
      const updatedUser = await updateCurrentUsername(username);

      setProfile((currentProfile) =>
        currentProfile
          ? {
              ...currentProfile,
              username: updatedUser.username,
              email: updatedUser.email,
            }
          : currentProfile
      );
      setUsernameDraft(updatedUser.username);
      setIsEditingUsername(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update your username. Please try again.'
      );
    } finally {
      setIsSavingUsername(false);
    }
  };

  const cancelUsernameEdit = () => {
    setUsernameDraft(profile?.username ?? '');
    setIsEditingUsername(false);
    setErrorMessage(null);
  };

  const handleLogout = async () => {
    if (isSigningOut) {
      return;
    }

    setErrorMessage(null);
    setIsSigningOut(true);

    try {
      await signOut();
      router.replace('/auth/login');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to log out. Please try again.'
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  const confirmLogout = () => {
    if (isSigningOut) {
      return;
    }

    Alert.alert('Log out?', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void handleLogout();
        },
      },
    ]);
  };

  const avatarInitials = (profile?.username?.trim() ||
    profile?.email?.split('@')[0] ||
    'XO')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  const winRate =
    gameStats && gameStats.games > 0
      ? Math.round((gameStats.wins / gameStats.games) * 100)
      : null;

  return (
    <SafeAreaView className="flex-1 bg-[#4A2C1C]" edges={['top', 'bottom']}>
      <ImageBackground
        source={require('../../assets/images/login-wood-background.jpg')}
        resizeMode="cover"
        style={{ flex: 1 }}
      >
        <View
          className="relative flex-1 overflow-hidden"
          style={{ backgroundColor: 'rgba(37, 18, 8, 0.36)' }}
        >
          <View className="absolute -right-24 -top-20 h-64 w-64 rounded-full border-[35px] border-[#C98A55]/25" />
          <View className="absolute -bottom-28 -left-24 h-64 w-64 rounded-full border-[35px] border-[#8B5030]/25" />

          <View className="mt-5 h-14 flex-row items-center px-4">
            <BackButton
              onPress={() => router.back()}
              accessibilityLabel="Go back"
            />
            <Text className="flex-1 text-center text-[17px] font-extrabold text-[#FFF1CE]">
              My profile
            </Text>
            <View className="h-12 w-12" />
          </View>

          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: 18,
              paddingTop: 16,
              paddingBottom: 28,
            }}
          >
            <View
              key="profile-header"
              className="relative mb-2 overflow-hidden rounded-[28px] border-2 border-[#C98A55] bg-[#704027] px-4 pb-5 pt-4 shadow-xl shadow-[#2A160D]"
            >
              <View className="absolute -right-8 -top-12 h-36 w-36 rounded-full border-[20px] border-[#C98A55]/20" />
              <View className="flex-row items-center">
                <View className="h-[78px] w-[78px] items-center justify-center rounded-full border-[3px] border-[#FFE2A3] bg-[#9B5C32] shadow-lg shadow-[#2A160D]">
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFF1CE" />
                  ) : (
                    <Text className="text-[25px] font-black text-[#FFF7DF]">
                      {avatarInitials}
                    </Text>
                  )}
                  <View className="absolute -bottom-1 -right-1 h-7 w-7 items-center justify-center rounded-full border-2 border-[#704027] bg-[#E3C47C]">
                    <Trophy size={13} color="#704027" strokeWidth={2.4} />
                  </View>
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#FFE2A3]">
                    Welcome back
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="mt-1 text-[21px] font-black text-[#FFF1CE]"
                  >
                    {isLoading
                      ? 'Loading profile'
                      : profile?.username ?? 'Choose a display name'}
                  </Text>
                  <View className="mt-1.5 flex-row items-center">
                    <Mail size={13} color="#DEC49A" strokeWidth={2} />
                    <Text
                      numberOfLines={1}
                      className="ml-1.5 flex-1 text-[11px] font-medium text-[#DEC49A]"
                    >
                      {profile?.email ?? 'Email not available'}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    setUsernameDraft(profile?.username ?? '');
                    setErrorMessage(null);
                    setIsEditingUsername(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Edit profile name"
                  disabled={!profile || isLoading || isSavingUsername}
                  className="ml-2 h-10 w-10 items-center justify-center rounded-full border border-[#C98A55] bg-[#704027] active:bg-[#8B5030]"
                >
                  <Pencil size={16} color="#FFE2A3" strokeWidth={2.2} />
                </Pressable>
              </View>
            </View>

            {isEditingUsername && (
              <View
                key="username-editor"
                className="mb-5 rounded-[20px] border border-[#C79A61] bg-[#F3DEB2] p-4"
              >
                <Text className="text-[10px] font-extrabold uppercase tracking-[1.2px] text-[#704827]">
                  Display name
                </Text>
                <TextInput
                  value={usernameDraft}
                  onChangeText={setUsernameDraft}
                  placeholder="Enter a username"
                  placeholderTextColor="#A78A67"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isSavingUsername}
                  accessibilityLabel="Username"
                  className="mt-2 rounded-[13px] border border-[#C79A61] bg-[#FFF7DF] px-3.5 py-3 text-[14px] font-bold text-[#412718]"
                />
                <View className="mt-3 flex-row justify-end">
                  <Pressable
                    onPress={cancelUsernameEdit}
                    disabled={isSavingUsername}
                    accessibilityRole="button"
                    className="mr-2 rounded-full px-4 py-2.5"
                  >
                    <Text className="text-[13px] font-bold text-[#8B6A49]">
                      Cancel
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      void handleSaveUsername();
                    }}
                    disabled={isSavingUsername}
                    accessibilityRole="button"
                    className="min-w-[94px] flex-row items-center justify-center rounded-full bg-[#704027] px-4 py-2.5"
                    style={{ opacity: isSavingUsername ? 0.6 : 1 }}
                  >
                    {isSavingUsername && (
                      <ActivityIndicator
                        size="small"
                        color="#FFF7DF"
                        className="mr-2"
                      />
                    )}
                    <Text className="text-[13px] font-bold text-[#FFF7DF]">
                      {isSavingUsername ? 'Saving' : 'Save'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {errorMessage && (
              <View
                key="profile-error"
                className="mb-3 rounded-[16px] border border-[#D49A7C] bg-[#F3D2C0] px-4 py-3"
              >
                <Text className="text-[13px] leading-5 text-[#8A2F24]">
                  {errorMessage}
                </Text>
              </View>
            )}

            <SectionTitle
              key="match-record-title"
              title="Match record"
              detail={
                isStatsLoading
                  ? 'Loading stats'
                  : gameStats
                    ? `${gameStats.games} games played`
                    : 'Stats unavailable'
              }
            />
            <View
              key="match-record-stats"
              className="overflow-hidden rounded-[25px] border border-[#C98A55] bg-[#5A341D] px-4 py-4 shadow-xl shadow-[#2A160D]"
            >
              <View className="flex-row items-center">
                <WinRateDonut
                  games={gameStats?.games ?? 0}
                  wins={gameStats?.wins ?? 0}
                  draws={gameStats?.draws ?? 0}
                  losses={gameStats?.losses ?? 0}
                  winRate={winRate}
                  isLoading={isStatsLoading}
                />
                <View className="ml-4 flex-1">
                  <StatLegendRow
                    value={gameStats?.wins ?? null}
                    label="Wins"
                    isLoading={isStatsLoading}
                    color="#A6B77A"
                  />
                  <StatLegendRow
                    value={gameStats?.draws ?? null}
                    label="Draws"
                    isLoading={isStatsLoading}
                    color="#E3C47C"
                  />
                  <StatLegendRow
                    value={gameStats?.losses ?? null}
                    label="Losses"
                    isLoading={isStatsLoading}
                    color="#C77864"
                  />
                </View>
              </View>
              <RecentForm
                results={recentResults}
                isLoading={isRecentLoading}
              />
              {recentErrorMessage && (
                <View className="mt-2 flex-row items-center justify-between">
                  <Text className="flex-1 text-[10px] font-medium text-[#F3D2C0]">
                    Recent form could not be loaded.
                  </Text>
                  <Pressable
                    onPress={retryProfileData}
                    accessibilityRole="button"
                    className="ml-2"
                  >
                    <Text className="text-[10px] font-extrabold text-[#FFE2A3]">
                      Retry
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            {statsErrorMessage && (
              <View
                key="stats-error"
                className="mt-3 rounded-[16px] border border-[#D49A7C] bg-[#F3D2C0] px-4 py-3"
              >
                <Text className="text-[13px] leading-5 text-[#8A2F24]">
                  {statsErrorMessage}
                </Text>
                <Pressable
                  onPress={retryProfileData}
                  accessibilityRole="button"
                  className="mt-2 self-start"
                >
                  <Text className="text-[13px] font-bold text-[#8A2F24]">
                    Retry profile stats
                  </Text>
                </Pressable>
              </View>
            )}

            <SectionTitle key="activity-title" title="Your activity" />
            <ProfileActionRow
              key="game-history-action"
              label="Game history"
              detail="Review your recent matches"
              icon={<History size={19} color="#704827" strokeWidth={2} />}
              onPress={() => router.push('/history')}
            />

            <Pressable
              key="sign-out-action"
              onPress={confirmLogout}
              disabled={isSigningOut}
              accessibilityRole="button"
              className="mt-auto flex-row items-center justify-center rounded-[18px] border border-[#B77A65] bg-[#4A2A18] px-4 py-3.5 active:bg-[#704027]"
              style={{ opacity: isSigningOut ? 0.6 : 1 }}
            >
              {isSigningOut ? (
                <ActivityIndicator size="small" color="#F3D2C0" />
              ) : (
                <LogOut size={18} color="#F3D2C0" strokeWidth={2.2} />
              )}
              <Text className="ml-2 text-[14px] font-extrabold text-[#F3D2C0]">
                {isSigningOut ? 'Signing out...' : 'Sign out'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}
