export type CoinTransactionType =
  | 'SIGNUP_BONUS'
  | 'GAME_REWARD'
  | 'STREAK_BONUS'
  | 'REVIEW_PURCHASE'
  | 'SECOND_CHANCE'
  | 'MYSTERY_GIFT'
  | 'ACHIEVEMENT_REWARD';

export type CoinTransactionReason =
  | 'SIGNUP_BONUS'
  | 'AI_WIN_EASY'
  | 'AI_WIN_MEDIUM'
  | 'AI_WIN_HARD'
  | 'AI_DRAW'
  | 'ONLINE_WIN'
  | 'ONLINE_LOSS'
  | 'ONLINE_DRAW'
  | 'WIN_STREAK_BONUS'
  | 'AI_REVIEW_EASY'
  | 'AI_REVIEW_MEDIUM'
  | 'AI_REVIEW_HARD'
  | 'AI_SECOND_CHANCE'
  | 'MYSTERY_GIFT'
  | 'MATCH_50_ACHIEVEMENT'
  | 'MATCH_100_ACHIEVEMENT';

export type UserWalletRow = {
  user_id: string;
  balance: number;
  created_at: string;
};

export type CoinTransactionRow = {
  id: string;
  user_id: string;
  transaction_type: CoinTransactionType;
  reason: CoinTransactionReason;
  amount: number;
  created_at: string;
};
