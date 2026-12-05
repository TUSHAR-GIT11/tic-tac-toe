import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';

type MatchResult = 'win' | 'loss' | 'draw';
type HistoryFilter = 'all' | MatchResult;

type MatchHistoryItem = {
  id: string;
  opponent: string;
  mode: string;
  result: MatchResult;
  playedAt: string;
};

const matchHistory: MatchHistoryItem[] = [];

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
    label: 'Victory',
    foreground: '#18845B',
    background: '#E8F8F0',
    marker: 'W',
  },
  loss: {
    label: 'Defeat',
    foreground: '#D34C62',
    background: '#FFF0F2',
    marker: 'L',
  },
  draw: {
    label: 'Draw',
    foreground: '#A56A16',
    background: '#FFF6E5',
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
      className={`mr-2 rounded-full px-4 py-2.5 ${
        selected
          ? 'bg-[#5638C8] shadow-md shadow-violet-300'
          : 'border border-white bg-white/80'
      }`}
    >
      <Text
        className={`text-sm font-bold ${
          selected ? 'text-white' : 'text-[#77748F]'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function MatchCard({ match }: { match: MatchHistoryItem }) {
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
    <View className="mb-3 rounded-[24px] border border-white bg-white p-4 shadow-lg shadow-violet-200/50">
      <View className="flex-row items-center">
        <View className="mr-3 h-12 w-12 items-center justify-center rounded-2xl bg-[#F0ECFF]">
          <Text className="text-xl font-black text-[#6546CE]">XO</Text>
        </View>
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-base font-extrabold text-[#211D3D]"
          >
            {match.opponent}
          </Text>
          <Text className="mt-1 text-xs font-medium text-[#77748F]">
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
      <View className="mt-4 flex-row items-center border-t border-[#F0EDFA] pt-3">
        <Text className="text-xs font-medium text-[#77748F]">
          {dateLabel}
        </Text>
        <View className="mx-2 h-1 w-1 rounded-full bg-[#B7B1CC]" />
        <Text className="text-xs font-medium text-[#77748F]">{timeLabel}</Text>
        <View className="ml-auto h-7 w-7 items-center justify-center rounded-full bg-[#F7F5FC]">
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
    <View className="mt-5 items-center rounded-[30px] border border-white bg-white px-6 py-9 shadow-xl shadow-violet-200/60">
      <View className="mb-5 h-24 w-24 items-center justify-center rounded-[30px] bg-[#F1EEFF]">
        <View className="h-[54px] w-[54px] overflow-hidden rounded-2xl border-2 border-[#C7BAF8] bg-white">
          <View className="flex-1 flex-row border-b border-[#DED6F7]">
            <View className="flex-1 items-center justify-center border-r border-[#DED6F7]">
              <Text className="text-base font-black text-[#6546CE]">X</Text>
            </View>
            <View className="flex-1 items-center justify-center">
              <Text className="text-base font-black text-[#C18BCF]">O</Text>
            </View>
          </View>
          <View className="flex-1 flex-row">
            <View className="flex-1 items-center justify-center border-r border-[#DED6F7]">
              <Text className="text-base font-black text-[#6546CE]">X</Text>
            </View>
            <View className="flex-1" />
          </View>
        </View>
      </View>
      <Text className="text-xl font-black tracking-tight text-[#211D3D]">
        No games played yet
      </Text>
      <Text className="mt-2 max-w-[260px] text-center text-sm leading-5 text-[#77748F]">
        Your match results will show up here after your first game. Ready to
        make your move?
      </Text>
      <Link href="/home" asChild>
        <Pressable
          accessibilityRole="button"
          className="mt-6 rounded-full bg-[#5638C8] px-6 py-3 shadow-md shadow-violet-300 active:bg-[#452DAA]"
        >
          <Text className="text-sm font-extrabold text-white">Play a game</Text>
        </Pressable>
      </Link>
    </View>
  );
}

export default function GameHistoryScreen() {
  const [activeFilter, setActiveFilter] = useState<HistoryFilter>('all');

  const visibleMatches = useMemo(
    () =>
      activeFilter === 'all'
        ? matchHistory
        : matchHistory.filter((match) => match.result === activeFilter),
    [activeFilter]
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F1EEFF]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-6 py-6">
          <View className="absolute -right-20 -top-16 h-56 w-56 rounded-full bg-white/50" />
          <View className="absolute -bottom-16 -left-20 h-52 w-52 rounded-full bg-[#DED6FF]/60" />

          <View className="mb-7 flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-extrabold uppercase tracking-[2px] text-[#6546CE]">
                XO ARENA
              </Text>
              <Text className="mt-1 text-[30px] font-black tracking-tight text-[#17152E]">
                Game history
              </Text>
              <Text className="mt-1 text-sm font-medium text-[#77748F]">
                Your journey, one match at a time
              </Text>
            </View>
            <Link href="/home" asChild>
              <Pressable
                accessibilityRole="button"
                className="rounded-full border border-white bg-white/90 px-4 py-2.5 shadow-sm shadow-violet-200"
              >
                <Text className="text-sm font-bold text-[#5638C8]">Home</Text>
              </Pressable>
            </Link>
          </View>

          <View className="mb-5 flex-row rounded-[22px] border border-white/80 bg-white/50 p-1.5">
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
            <Text className="text-base font-extrabold text-[#211D3D]">
              Recent matches
            </Text>
            <Text className="text-xs font-semibold text-[#77748F]">
              {visibleMatches.length}{' '}
              {visibleMatches.length === 1 ? 'match' : 'matches'}
            </Text>
          </View>

          {visibleMatches.length > 0 ? (
            visibleMatches.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))
          ) : (
            <EmptyHistory />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
