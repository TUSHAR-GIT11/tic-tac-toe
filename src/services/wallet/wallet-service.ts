import { supabase } from '@/services/supabase/client';
import type {
  CoinTransactionReason,
  CoinTransactionType,
} from '@/services/wallet/types';
import type { AiDifficulty } from '@/components/game/minimax';

export type WalletActivityItem = {
  id: string;
  transactionType: CoinTransactionType;
  reason: CoinTransactionReason;
  amount: number;
  createdAt: string;
};

export type WinStreakRewardsStatus = {
  currentWins: number;
  longestWins: number;
  rewardedMilestones: number[];
};

export type GameRewardBreakdown = {
  baseReward: number;
  streakReward: 0 | 25 | 50 | 100;
};

export type WinStreakRewardAmount = Exclude<
  GameRewardBreakdown['streakReward'],
  0
>;

export function isWinStreakRewardAmount(
  amount: number | undefined
): amount is WinStreakRewardAmount {
  return amount === 25 || amount === 50 || amount === 100;
}

export type MysteryGiftStatus = {
  completedMatches: number;
  progress: number;
  unlockedGifts: number;
  claimedGifts: number;
  availableGifts: number;
  matchesUntilNextGift: number;
};

export type MysteryGiftClaim = {
  claimed: boolean;
  rewardAmount: number | null;
  milestoneMatchCount?: number;
  walletBalance: number;
  completedMatches: number;
  progress: number;
  availableGifts: number;
};

export type MatchAchievement = {
  milestoneMatches: 50 | 100;
  rewardAmount: 100 | 250;
  unlocked: boolean;
  claimed: boolean;
};

export type MatchAchievementStatus = {
  completedMatches: number;
  achievements: MatchAchievement[];
};

export type MatchAchievementClaim = {
  claimed: boolean;
  milestoneMatches: 50 | 100;
  rewardAmount: 100 | 250 | null;
  walletBalance: number;
  completedMatches: number;
};

export type AiGameReviewMove = {
  position: number;
  mark: 'X' | 'O';
};

export type AiGameReviewAccess =
  | { available: false; unlocked: false; reason: 'legacy_game' }
  | {
      available: true;
      unlocked: false;
      difficulty: AiDifficulty;
      cost: number;
      balance?: number;
      insufficientCoins?: boolean;
    }
  | {
      available: true;
      unlocked: true;
      difficulty: AiDifficulty;
      result: 'win' | 'loss' | 'draw';
      moves: AiGameReviewMove[];
    };

export type AiGameReviewPurchase = {
  available: boolean;
  unlocked: boolean;
  alreadyUnlocked?: boolean;
  insufficientCoins?: boolean;
  reason?: 'legacy_game';
  difficulty?: AiDifficulty;
  cost?: number;
  balance?: number;
};

const transactionTypes: CoinTransactionType[] = [
  'SIGNUP_BONUS',
  'GAME_REWARD',
  'STREAK_BONUS',
  'REVIEW_PURCHASE',
  'SECOND_CHANCE',
  'MYSTERY_GIFT',
  'ACHIEVEMENT_REWARD',
];

const transactionReasons: CoinTransactionReason[] = [
  'SIGNUP_BONUS',
  'AI_WIN_EASY',
  'AI_WIN_MEDIUM',
  'AI_WIN_HARD',
  'AI_DRAW',
  'ONLINE_WIN',
  'ONLINE_LOSS',
  'ONLINE_DRAW',
  'WIN_STREAK_BONUS',
  'AI_REVIEW_EASY',
  'AI_REVIEW_MEDIUM',
  'AI_REVIEW_HARD',
  'AI_SECOND_CHANCE',
  'MYSTERY_GIFT',
  'MATCH_50_ACHIEVEMENT',
  'MATCH_100_ACHIEVEMENT',
];

function isTransactionType(value: unknown): value is CoinTransactionType {
  return transactionTypes.some((type) => type === value);
}

function isTransactionReason(value: unknown): value is CoinTransactionReason {
  return transactionReasons.some((reason) => reason === value);
}

function isDifficulty(value: unknown): value is AiDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isMysteryGiftReward(value: unknown): value is number {
  return value === 5 || value === 10 || value === 20 || value === 50 || value === 100;
}

function parseMysteryGiftStatus(value: unknown): MysteryGiftStatus {
  if (
    !isRecord(value) ||
    !isNonNegativeInteger(value.completedMatches) ||
    !isNonNegativeInteger(value.progress) ||
    value.progress > 9 ||
    !isNonNegativeInteger(value.unlockedGifts) ||
    !isNonNegativeInteger(value.claimedGifts) ||
    !isNonNegativeInteger(value.availableGifts) ||
    !isNonNegativeInteger(value.matchesUntilNextGift) ||
    value.availableGifts > value.unlockedGifts ||
    value.completedMatches % 10 !== value.progress ||
    value.unlockedGifts !== Math.floor(value.completedMatches / 10) ||
    value.claimedGifts + value.availableGifts !== value.unlockedGifts ||
    value.matchesUntilNextGift !==
      (value.availableGifts > 0 ? 0 : 10 - value.progress)
  ) {
    throw new Error('The mystery gift service returned invalid progress.');
  }

  return {
    completedMatches: value.completedMatches,
    progress: value.progress,
    unlockedGifts: value.unlockedGifts,
    claimedGifts: value.claimedGifts,
    availableGifts: value.availableGifts,
    matchesUntilNextGift: value.matchesUntilNextGift,
  };
}

function parseMysteryGiftClaim(value: unknown): MysteryGiftClaim {
  if (
    !isRecord(value) ||
    typeof value.claimed !== 'boolean' ||
    !isNonNegativeInteger(value.walletBalance) ||
    !isNonNegativeInteger(value.completedMatches) ||
    !isNonNegativeInteger(value.progress) ||
    value.progress > 9 ||
    value.completedMatches % 10 !== value.progress ||
    !isNonNegativeInteger(value.availableGifts) ||
    value.availableGifts > Math.floor(value.completedMatches / 10)
  ) {
    throw new Error('The mystery gift service returned an invalid claim.');
  }

  if (!value.claimed) {
    if (value.rewardAmount !== null || value.availableGifts !== 0) {
      throw new Error('The mystery gift service returned an invalid claim.');
    }

    return {
      claimed: false,
      rewardAmount: null,
      walletBalance: value.walletBalance,
      completedMatches: value.completedMatches,
      progress: value.progress,
      availableGifts: value.availableGifts,
    };
  }

  if (
    !isMysteryGiftReward(value.rewardAmount) ||
    !isNonNegativeInteger(value.milestoneMatchCount) ||
    value.milestoneMatchCount < 10 ||
    value.milestoneMatchCount % 10 !== 0 ||
    value.milestoneMatchCount !==
      (Math.floor(value.completedMatches / 10) - value.availableGifts) * 10
  ) {
    throw new Error('The mystery gift service returned invalid reward details.');
  }

  return {
    claimed: true,
    rewardAmount: value.rewardAmount,
    milestoneMatchCount: value.milestoneMatchCount,
    walletBalance: value.walletBalance,
    completedMatches: value.completedMatches,
    progress: value.progress,
    availableGifts: value.availableGifts,
  };
}

function parseMatchAchievementStatus(value: unknown): MatchAchievementStatus {
  if (
    !isRecord(value) ||
    !isNonNegativeInteger(value.completedMatches) ||
    !Array.isArray(value.achievements) ||
    value.achievements.length !== 2
  ) {
    throw new Error('The achievement service returned invalid progress.');
  }

  const completedMatches = value.completedMatches;
  const expected = [
    { milestoneMatches: 50, rewardAmount: 100 },
    { milestoneMatches: 100, rewardAmount: 250 },
  ] as const;
  const achievements = value.achievements.map((achievement, index) => {
    const milestone = expected[index];
    if (
      !isRecord(achievement) ||
      achievement.milestoneMatches !== milestone.milestoneMatches ||
      achievement.rewardAmount !== milestone.rewardAmount ||
      typeof achievement.unlocked !== 'boolean' ||
      typeof achievement.claimed !== 'boolean' ||
      achievement.unlocked !==
        (completedMatches >= milestone.milestoneMatches) ||
      (achievement.claimed && !achievement.unlocked)
    ) {
      throw new Error('The achievement service returned invalid progress.');
    }

    return {
      milestoneMatches: milestone.milestoneMatches,
      rewardAmount: milestone.rewardAmount,
      unlocked: achievement.unlocked,
      claimed: achievement.claimed,
    };
  });

  return {
    completedMatches,
    achievements,
  };
}

function parseMatchAchievementClaim(value: unknown): MatchAchievementClaim {
  if (
    !isRecord(value) ||
    typeof value.claimed !== 'boolean' ||
    (value.milestoneMatches !== 50 && value.milestoneMatches !== 100) ||
    !isNonNegativeInteger(value.walletBalance) ||
    !isNonNegativeInteger(value.completedMatches)
  ) {
    throw new Error('The achievement service returned an invalid claim.');
  }

  const expectedReward = value.milestoneMatches === 50 ? 100 : 250;
  if (!value.claimed) {
    if (value.rewardAmount !== null) {
      throw new Error('The achievement service returned an invalid claim.');
    }
    return {
      claimed: false,
      milestoneMatches: value.milestoneMatches,
      rewardAmount: null,
      walletBalance: value.walletBalance,
      completedMatches: value.completedMatches,
    };
  }

  if (
    value.rewardAmount !== expectedReward ||
    value.completedMatches < value.milestoneMatches
  ) {
    throw new Error('The achievement service returned invalid reward details.');
  }

  return {
    claimed: true,
    milestoneMatches: value.milestoneMatches,
    rewardAmount: expectedReward,
    walletBalance: value.walletBalance,
    completedMatches: value.completedMatches,
  };
}

function parseReviewAccess(value: unknown): AiGameReviewAccess {
  if (!isRecord(value) || typeof value.available !== 'boolean') {
    throw new Error('The review service returned an invalid response.');
  }
  if (value.available === false) {
    if (value.reason !== 'legacy_game') {
      throw new Error('The review service returned an invalid unavailable state.');
    }
    return { available: false, unlocked: false, reason: 'legacy_game' };
  }

  if (typeof value.unlocked !== 'boolean' || !isDifficulty(value.difficulty)) {
    throw new Error('The review service returned invalid review details.');
  }

  if (!value.unlocked) {
    if (typeof value.cost !== 'number' || !Number.isInteger(value.cost)) {
      throw new Error('The review service returned an invalid review price.');
    }
    return {
      available: true,
      unlocked: false,
      difficulty: value.difficulty,
      cost: value.cost,
      ...(typeof value.balance === 'number' ? { balance: value.balance } : {}),
      ...(value.insufficient_coins === true ? { insufficientCoins: true } : {}),
    };
  }

  if (
    (value.result !== 'win' && value.result !== 'loss' && value.result !== 'draw') ||
    !Array.isArray(value.moves)
  ) {
    throw new Error('The review service returned invalid game moves.');
  }

  const moves: AiGameReviewMove[] = [];
  for (const move of value.moves) {
    if (
      !isRecord(move) ||
      typeof move.position !== 'number' ||
      !Number.isInteger(move.position) ||
      move.position < 0 ||
      move.position > 8 ||
      (move.mark !== 'X' && move.mark !== 'O')
    ) {
      throw new Error('The review service returned invalid game moves.');
    }
    moves.push({ position: move.position, mark: move.mark });
  }

  return {
    available: true,
    unlocked: true,
    difficulty: value.difficulty,
    result: value.result,
    moves,
  };
}

function parseReviewPurchase(value: unknown): AiGameReviewPurchase {
  if (
    !isRecord(value) ||
    typeof value.available !== 'boolean' ||
    typeof value.unlocked !== 'boolean'
  ) {
    throw new Error('The wallet service returned an invalid purchase response.');
  }

  if (value.reason !== undefined && value.reason !== 'legacy_game') {
    throw new Error('The wallet service returned an invalid purchase reason.');
  }
  if (value.difficulty !== undefined && !isDifficulty(value.difficulty)) {
    throw new Error('The wallet service returned an invalid review difficulty.');
  }

  return {
    available: value.available,
    unlocked: value.unlocked,
    ...(value.already_unlocked === true ? { alreadyUnlocked: true } : {}),
    ...(value.insufficient_coins === true ? { insufficientCoins: true } : {}),
    ...(value.reason === 'legacy_game' ? { reason: 'legacy_game' } : {}),
    ...(isDifficulty(value.difficulty) ? { difficulty: value.difficulty } : {}),
    ...(typeof value.cost === 'number' ? { cost: value.cost } : {}),
    ...(typeof value.balance === 'number' ? { balance: value.balance } : {}),
  };
}

export async function getMyWalletActivity({
  includeAllTransactions = false,
}: {
  includeAllTransactions?: boolean;
} = {}): Promise<{
  balance: number | null;
  transactions: WalletActivityItem[];
}> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    throw userError;
  }
  if (!user) {
    throw new Error('Please sign in to view your wallet.');
  }

  const transactionsQuery = supabase
    .from('coin_transactions')
    .select('id, transaction_type, reason, amount, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });
  const transactionsRequest = includeAllTransactions
    ? transactionsQuery
    : transactionsQuery.limit(5);

  const [walletResult, transactionsResult] = await Promise.all([
    supabase
      .from('user_wallets')
      .select('balance')
      .eq('user_id', user.id)
      .maybeSingle(),
    transactionsRequest,
  ]);
  if (walletResult.error) {
    throw walletResult.error;
  }
  if (transactionsResult.error) {
    throw transactionsResult.error;
  }

  const transactions = transactionsResult.data ?? [];
  return {
    balance: walletResult.data?.balance ?? null,
    transactions: transactions.map((transaction) => {
      if (
        !isTransactionType(transaction.transaction_type) ||
        !isTransactionReason(transaction.reason)
      ) {
        throw new Error('Your wallet contains an unsupported transaction record.');
      }
      return {
        id: transaction.id,
        transactionType: transaction.transaction_type,
        reason: transaction.reason,
        amount: transaction.amount,
        createdAt: transaction.created_at,
      };
    }),
  };
}

export async function getMysteryGiftStatus(): Promise<MysteryGiftStatus> {
  const { data, error } = await supabase.rpc('get_mystery_gift_status');
  if (error) {
    throw error;
  }

  return parseMysteryGiftStatus(data);
}

export async function claimMysteryGift(): Promise<MysteryGiftClaim> {
  const { data, error } = await supabase.rpc('claim_mystery_gift');
  if (error) {
    throw error;
  }

  return parseMysteryGiftClaim(data);
}

export async function getMatchAchievementStatus(): Promise<MatchAchievementStatus> {
  const { data, error } = await supabase.rpc('get_match_achievement_status');
  if (error) {
    throw error;
  }

  return parseMatchAchievementStatus(data);
}

export async function getWinStreakRewardsStatus(): Promise<WinStreakRewardsStatus> {
  const { data, error } = await supabase.rpc('get_my_win_streak_rewards');
  if (error) throw error;
  if (
    !data ||
    !Number.isInteger(data.currentWins) ||
    data.currentWins < 0 ||
    !Number.isInteger(data.longestWins) ||
    data.longestWins < data.currentWins ||
    !Array.isArray(data.rewardedMilestones) ||
    data.rewardedMilestones.some((milestone: unknown) =>
      ![3, 5, 10].includes(milestone as number)
    )
  ) {
    throw new Error('The Win Streak Rewards status is invalid.');
  }
  return data as WinStreakRewardsStatus;
}

export async function claimMatchAchievement(
  milestoneMatches: 50 | 100
): Promise<MatchAchievementClaim> {
  const { data, error } = await supabase.rpc('claim_match_achievement', {
    p_milestone_matches: milestoneMatches,
  });
  if (error) {
    throw error;
  }

  return parseMatchAchievementClaim(data);
}

type GameRewardLookup =
  | { gameMode: 'ai'; gameId: string }
  | { gameMode: 'online'; roomId: string; round: number };

function isStreakRewardAmount(
  amount: number
): amount is GameRewardBreakdown['streakReward'] {
  return amount === 0 || amount === 25 || amount === 50 || amount === 100;
}

async function getGameRewardBreakdown(
  lookup: GameRewardLookup
): Promise<GameRewardBreakdown> {
  const { data, error } =
    lookup.gameMode === 'ai'
      ? await supabase
          .from('game_reward_events')
          .select('base_reward, streak_reward')
          .eq('game_mode', 'ai')
          .eq('source_game_id', lookup.gameId)
          .maybeSingle()
      : await supabase
          .from('game_reward_events')
          .select('base_reward, streak_reward')
          .eq('game_mode', 'online')
          .eq('source_room_id', lookup.roomId)
          .eq('source_round', lookup.round)
          .maybeSingle();

  if (error) {
    throw error;
  }
  if (
    !data ||
    !Number.isInteger(data.base_reward) ||
    data.base_reward < 0 ||
    !Number.isInteger(data.streak_reward) ||
    !isStreakRewardAmount(data.streak_reward)
  ) {
    throw new Error('The match reward details could not be found.');
  }

  return {
    baseReward: data.base_reward,
    streakReward: data.streak_reward,
  };
}

export function getAiGameRewardBreakdown(
  gameId: string
): Promise<GameRewardBreakdown> {
  return getGameRewardBreakdown({ gameMode: 'ai', gameId });
}

export function getOnlineGameRewardBreakdown(
  roomId: string,
  round: number
): Promise<GameRewardBreakdown> {
  return getGameRewardBreakdown({ gameMode: 'online', roomId, round });
}

export async function getAiGameReview(
  gameId: string
): Promise<AiGameReviewAccess> {
  const { data, error } = await supabase.rpc('get_ai_game_review', {
    p_game_id: gameId,
  });
  if (error) {
    throw error;
  }
  return parseReviewAccess(data);
}

export async function purchaseAiGameReview(
  gameId: string
): Promise<AiGameReviewPurchase> {
  const { data, error } = await supabase.rpc('buy_ai_game_review', {
    p_game_id: gameId,
  });
  if (error) {
    throw error;
  }
  return parseReviewPurchase(data);
}
