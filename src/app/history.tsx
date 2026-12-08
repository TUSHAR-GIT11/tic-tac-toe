import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { BackButton } from '@/components/ui/back-button';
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
    foreground: '#587340',
    background: '#E6EBCF',
    marker: 'W',
  },
  loss: {
    label: 'Loss',
    foreground: '#A23B27',
    background: '#F3D2C0',
    marker: 'L',
  },
  draw: {
    label: 'Draw',
    foreground: '#8B6A49',
    background: '#F2D7A3',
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
        borderColor: '#C79A61',
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: selected ? '#704027' : '#FFF7DF',
        ...(selected
          ? {
              elevation: 3,
              shadowColor: '#2A160D',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.22,
              shadowRadius: 4,
            }
          : {}),
      }}
    >
      <Text
        style={{
          color: selected ? '#FFF1CE' : '#704827',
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
    <View className="mb-3 rounded-[22px] border-2 border-[#4A2A18] bg-[#F3DEB2] p-4 shadow-lg shadow-[#2A160D]">
      <View className="flex-row items-center">
        <View className="mr-3 h-12 w-12 flex-row items-center justify-center rounded-[15px] border border-[#C79A61] bg-[#FFF7DF]">
          <Text className="text-[17px] font-black text-[#A23B27]">X</Text>
          <Text className="ml-[-2px] mt-2 text-[15px] font-black text-[#5A7A43]">
            O
          </Text>
        </View>
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-base font-extrabold text-[#412718]"
          >
            {match.opponent}
          </Text>
          <Text className="mt-1 text-xs font-medium text-[#8B6A49]">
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
      <View className="mt-4 flex-row items-center border-t border-[#C79A61]/70 pt-3">
        <Text className="text-xs font-medium text-[#8B6A49]">
          {dateLabel}
        </Text>
        <View className="mx-2 h-1 w-1 rounded-full bg-[#A87943]" />
        <Text className="text-xs font-medium text-[#8B6A49]">{timeLabel}</Text>
        <View className="ml-auto h-7 w-7 items-center justify-center rounded-full bg-[#FFF7DF]">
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
    <View className="mt-5 items-center rounded-[28px] border-2 border-[#4A2A18] bg-[#F3DEB2] px-6 py-9 shadow-xl shadow-[#2A160D]">
      <View className="mb-5 h-24 w-24 items-center justify-center rounded-[28px] border border-[#C79A61] bg-[#FFF7DF]">
        <View className="h-[54px] w-[54px] overflow-hidden rounded-2xl border-2 border-[#C79A61] bg-[#F3DEB2]">
          <View className="flex-1 flex-row border-b border-[#C79A61]">
            <View className="flex-1 items-center justify-center border-r border-[#C79A61]">
              <Text className="text-base font-black text-[#A23B27]">X</Text>
            </View>
            <View className="flex-1 items-center justify-center">
              <Text className="text-base font-black text-[#5A7A43]">O</Text>
            </View>
          </View>
          <View className="flex-1 flex-row">
            <View className="flex-1 items-center justify-center border-r border-[#C79A61]">
              <Text className="text-base font-black text-[#A23B27]">X</Text>
            </View>
            <View className="flex-1" />
          </View>
        </View>
      </View>
      <Text className="text-xl font-black tracking-tight text-[#412718]">
        No games played yet
      </Text>
      <Text className="mt-2 max-w-[260px] text-center text-sm leading-5 text-[#8B6A49]">
        Your match results will show up here after your first game. Ready to
        make your move?
      </Text>
      <Link href="/home" asChild>
        <Pressable
          accessibilityRole="button"
          className="mt-6 rounded-full border border-[#4A2A18] bg-[#8B5030] px-6 py-3 shadow-md shadow-[#2A160D] active:bg-[#704027]"
        >
          <Text className="text-sm font-extrabold text-[#FFF1CE]">Play a game</Text>
        </Pressable>
      </Link>
    </View>
  );
}

function LoadingHistory() {
  return (
    <View className="mt-5 items-center rounded-[28px] border-2 border-[#4A2A18] bg-[#F3DEB2] px-6 py-9 shadow-xl shadow-[#2A160D]">
      <ActivityIndicator size="large" color="#8B5030" />
      <Text className="mt-4 text-sm font-semibold text-[#8B6A49]">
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
    <View className="mt-5 items-center rounded-[28px] border-2 border-[#B77A65] bg-[#F3D2C0] px-6 py-9 shadow-xl shadow-[#2A160D]">
      <Text className="text-center text-base font-extrabold text-[#8A2F24]">
        Could not load game history
      </Text>
      <Text className="mt-2 text-center text-sm leading-5 text-[#8A2F24]">
        {message}
      </Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        className="mt-5 rounded-full border border-[#4A2A18] bg-[#8B5030] px-6 py-3 shadow-md shadow-[#2A160D] active:bg-[#704027]"
      >
        <Text className="text-sm font-extrabold text-[#FFF1CE]">Try again</Text>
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
    <SafeAreaView className="flex-1 bg-[#4A2C1C]" edges={['top', 'bottom']}>
      <ImageBackground
        source={require('../../assets/images/login-wood-background.jpg')}
        resizeMode="cover"
        style={{ flex: 1 }}
      >
        <View
          className="flex-1"
          style={{ backgroundColor: 'rgba(37, 18, 8, 0.34)' }}
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-5 pb-8 pt-5">
              <View className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[42px] border-[#6C422B]/40" />
              <View className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full border-[36px] border-[#8B5030]/30" />

              <View className="mb-6 flex-row items-center">
                <BackButton
                  onPress={() => router.back()}
                  accessibilityLabel="Go back"
                />
                <View className="ml-3 flex-1">
                  <Text className="text-[24px] font-black tracking-[-0.5px] text-[#FFF1CE]">
                    Game history
                  </Text>
                  <Text className="mt-0.5 text-[12px] font-medium text-[#DEC49A]">
                    Your matches, all in one place
                  </Text>
                </View>
              </View>

              <View className="mb-5 flex-row rounded-[20px] border-2 border-[#4A2A18] bg-[#F3DEB2] p-1.5 shadow-md shadow-[#2A160D]">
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
                <Text className="text-[16px] font-extrabold text-[#FFF1CE]">
                  Recent matches
                </Text>
                <Text className="text-[11px] font-semibold text-[#DEC49A]">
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
      </ImageBackground>
    </SafeAreaView>
  );
}
