import { Coins } from 'lucide-react-native';
import { Text, View } from 'react-native';
import type { WalletActivityItem } from '@/services/wallet/wallet-service';
import type { CoinTransactionReason } from '@/services/wallet/types';

const transactionLabels: Record<CoinTransactionReason, string> = {
  SIGNUP_BONUS: 'Signup bonus',
  AI_WIN_EASY: 'Easy AI win',
  AI_WIN_MEDIUM: 'Medium AI win',
  AI_WIN_HARD: 'Hard AI win',
  AI_DRAW: 'AI game draw',
  ONLINE_WIN: 'Online win',
  ONLINE_LOSS: 'Online game reward',
  ONLINE_DRAW: 'Online game draw',
  WIN_STREAK_BONUS: 'Win streak reward',
  AI_REVIEW_EASY: 'Easy game review',
  AI_REVIEW_MEDIUM: 'Medium game review',
  AI_REVIEW_HARD: 'Hard game review',
  AI_SECOND_CHANCE: 'AI Second Chance',
  MYSTERY_GIFT: 'Mystery gift',
  MATCH_50_ACHIEVEMENT: '50-match achievement',
  MATCH_100_ACHIEVEMENT: '100-match achievement',
};

export function WalletActivityRow({
  transaction,
}: {
  transaction: WalletActivityItem;
}) {
  return (
    <View className="flex-row items-center border-t border-[#78613A]/70 py-3">
      <View
        className={`mr-3 h-12 w-12 items-center justify-center rounded-[15px] ${
          transaction.amount < 0
            ? 'bg-[#A96C50]/20'
            : 'bg-[#CFA65A]/15'
        }`}
      >
        <Coins
          size={21}
          color={transaction.amount < 0 ? '#F3D2C0' : '#F6D991'}
          strokeWidth={2}
        />
      </View>
      <View className="flex-1 pr-3">
        <Text className="text-[14px] font-extrabold text-[#F5EBD8]">
          {transactionLabels[transaction.reason]}
        </Text>
        <Text className="mt-0.5 text-[11px] font-medium text-[#BBAE95]">
          {new Date(transaction.createdAt).toLocaleDateString()}
        </Text>
      </View>
      <View
        className={`min-w-[64px] items-center rounded-full px-3 py-2 ${
          transaction.amount < 0 ? 'bg-[#A96C50]/30' : 'bg-[#CFA65A]/20'
        }`}
      >
        <Text
          className={`text-[14px] font-black ${
            transaction.amount < 0 ? 'text-[#F3D2C0]' : 'text-[#F6D991]'
          }`}
        >
          {transaction.amount > 0 ? '+' : ''}
          {transaction.amount}
        </Text>
      </View>
    </View>
  );
}
