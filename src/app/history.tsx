import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { BackButton } from '@/components/ui/back-button';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';
import {
  getGameHistory,
  type GameHistoryItem,
  type MatchResult,
} from '@/services/game/game-history-service';

type HistoryFilter = 'all' | MatchResult;

const filters: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'win', label: 'Wins' },
  { value: 'loss', label: 'Losses' },
  { value: 'draw', label: 'Draws' },
];

const resultStyles: Record<
  MatchResult,
  { label: string; foreground: string; background: string; marker: string }
> = {
  win: {
    label: 'Win',
    foreground: '#17140E',
    background: '#CFA65A',
    marker: 'W',
  },
  loss: {
    label: 'Loss',
    foreground: '#F3D2C0',
    background: '#5B3023',
    marker: 'L',
  },
  draw: {
    label: 'Draw',
    foreground: '#302516',
    background: '#FFEBC2',
    marker: 'D',
  },
};

type FilterChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function FilterChip({ label, selected, onPress }: FilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        marginRight: 8,
        borderRadius: 999,
        borderWidth: selected ? 0 : 1,
        borderColor: '#78613A',
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: selected ? '#CFA65A' : '#211F1B',
        ...(selected
          ? {
              elevation: 3,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.22,
              shadowRadius: 4,
            }
          : {}),
      }}
    >
      <Text
        style={{
          color: selected ? '#17140E' : '#BBAE95',
          fontSize: 14,
          fontWeight: '700',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function MatchCard({ match }: { match: GameHistoryItem }) {
  const resultStyle = resultStyles[match.result];
  const playedAt = new Date(match.playedAt);
  const dateLabel = playedAt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeLabel = playedAt.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <View className="mb-3 rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 p-4 shadow-lg shadow-black">
      <View className="flex-row items-center">
        <View className="mr-3 h-12 w-12 flex-row items-center justify-center rounded-[15px] border border-[#8F6C35] bg-[#29251C]">
          <Text className="text-[17px] font-black text-[#F6D991]">X</Text>
          <Text className="ml-[-2px] mt-2 text-[15px] font-black text-[#FFEBC2]">
            O
          </Text>
        </View>
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-base font-extrabold text-[#F5EBD8]"
          >
            {match.opponent}
          </Text>
          <Text className="mt-1 text-xs font-medium text-[#BBAE95]">
            {match.mode}
          </Text>
        </View>
        <View
          className="rounded-full px-3 py-1.5"
          style={{ backgroundColor: resultStyle.background }}
        >
          <Text
            className="text-xs font-extrabold"
            style={{ color: resultStyle.foreground }}
          >
            {resultStyle.label}
          </Text>
        </View>
      </View>
      <View className="mt-4 flex-row items-center border-t border-[#78613A]/70 pt-3">
        <Text className="text-xs font-medium text-[#BBAE95]">
          {dateLabel}
        </Text>
        <View className="mx-2 h-1 w-1 rounded-full bg-[#CFA65A]" />
        <Text className="text-xs font-medium text-[#BBAE95]">{timeLabel}</Text>
        <View className="ml-auto h-7 w-7 items-center justify-center rounded-full bg-[#29251C]">
          <Text
            className="text-xs font-black"
            style={{ color: resultStyle.foreground }}
          >
            {resultStyle.marker}
          </Text>
        </View>
      </View>
    </View>
  );
}

function EmptyHistory() {
  return (
    <View className="mt-5 items-center rounded-[28px] border border-[#78613A] bg-[#211F1B]/95 px-6 py-9 shadow-xl shadow-black">
      <View className="mb-5 h-24 w-24 items-center justify-center rounded-[28px] border border-[#78613A] bg-[#29251C]">
        <View className="h-[54px] w-[54px] overflow-hidden rounded-2xl border-2 border-[#78613A] bg-[#211F1B]">
          <View className="flex-1 flex-row border-b border-[#78613A]">
            <View className="flex-1 items-center justify-center border-r border-[#78613A]">
              <Text className="text-base font-black text-[#F6D991]">X</Text>
            </View>
            <View className="flex-1 items-center justify-center">
              <Text className="text-base font-black text-[#FFEBC2]">O</Text>
            </View>
          </View>
          <View className="flex-1 flex-row">
            <View className="flex-1 items-center justify-center border-r border-[#78613A]">
              <Text className="text-base font-black text-[#F6D991]">X</Text>
            </View>
            <View className="flex-1" />
          </View>
        </View>
      </View>
      <Text className="text-xl font-black tracking-tight text-[#F5EBD8]">
        No games played yet
      </Text>
      <Text className="mt-2 max-w-[260px] text-center text-sm leading-5 text-[#BBAE95]">
        Your match results will show up here after your first game. Ready to
        make your move?
      </Text>
      <Link href="/home" asChild>
        <Pressable
          accessibilityRole="button"
          className="mt-6 rounded-full border border-[#8F6426] bg-[#CFA65A] px-6 py-3 shadow-md shadow-black active:bg-[#B98A3F]"
        >
          <Text className="text-sm font-extrabold text-[#17140E]">Play a game</Text>
        </Pressable>
      </Link>
    </View>
  );
}

function LoadingHistory() {
  return (
    <View className="mt-5 items-center rounded-[28px] border border-[#78613A] bg-[#211F1B]/95 px-6 py-9 shadow-xl shadow-black">
      <ActivityIndicator size="large" color="#F6D991" />
      <Text className="mt-4 text-sm font-semibold text-[#BBAE95]">
        Loading your matches...
      </Text>
    </View>
  );
}

function HistoryError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View className="mt-5 items-center rounded-[28px] border border-[#8A5E43] bg-[#2D2218] px-6 py-9 shadow-xl shadow-black">
      <Text className="text-center text-base font-extrabold text-[#F3D2C0]">
        Could not load game history
      </Text>
      <Text className="mt-2 text-center text-sm leading-5 text-[#D8B9A5]">
        {message}
      </Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        className="mt-5 rounded-full border border-[#8F6426] bg-[#CFA65A] px-6 py-3 shadow-md shadow-black active:bg-[#B98A3F]"
      >
        <Text className="text-sm font-extrabold text-[#17140E]">Try again</Text>
      </Pressable>
    </View>
  );
}

export default function GameHistoryScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<HistoryFilter>('all');
  const [matches, setMatches] = useState<GameHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    getGameHistory()
      .then((loadedMatches) => {
        if (isMounted) {
          setMatches(loadedMatches);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setMatches([]);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load your games. Please try again.'
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const loadMatches = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      setMatches(await getGameHistory());
    } catch (error) {
      setMatches([]);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load your games. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const retryLoadMatches = () => {
    setIsLoading(true);
    setErrorMessage(null);
    void loadMatches();
  };

  const visibleMatches = useMemo(
    () =>
      activeFilter === 'all'
        ? matches
        : matches.filter((match) => match.result === activeFilter),
    [activeFilter, matches]
  );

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
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-5 pb-8 pt-5">
              <View className="mb-6 flex-row items-center">
                <BackButton
                  onPress={() => router.back()}
                  accessibilityLabel="Go back"
                  compact
                />
                <View className="ml-3 flex-1">
                  <Text className="text-[24px] font-black tracking-[-0.5px] text-[#F5EBD8]">
                    Game history
                  </Text>
                  <Text className="mt-0.5 text-[12px] font-medium text-[#BBAE95]">
                    Your matches, all in one place
                  </Text>
                </View>
              </View>

              <View className="mb-5 flex-row rounded-[20px] border border-[#78613A] bg-[#211F1B]/95 p-1.5 shadow-md shadow-black">
                {filters.map((filter) => (
                  <FilterChip
                    key={filter.value}
                    label={filter.label}
                    selected={activeFilter === filter.value}
                    onPress={() => setActiveFilter(filter.value)}
                  />
                ))}
              </View>

              <View className="mb-3 flex-row items-center justify-between px-1">
                <Text className="text-[16px] font-extrabold text-[#F5EBD8]">
                  Recent matches
                </Text>
                <Text className="text-[11px] font-semibold text-[#BBAE95]">
                  {isLoading
                    ? 'Loading'
                    : `${visibleMatches.length} ${
                        visibleMatches.length === 1 ? 'match' : 'matches'
                      }`}
                </Text>
              </View>

              {isLoading ? (
                <LoadingHistory />
              ) : errorMessage ? (
                <HistoryError
                  message={errorMessage}
                  onRetry={retryLoadMatches}
                />
              ) : visibleMatches.length > 0 ? (
                visibleMatches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))
              ) : (
                <EmptyHistory />
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}
