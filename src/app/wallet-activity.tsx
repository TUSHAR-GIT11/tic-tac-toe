import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Coins } from 'lucide-react-native';
import { BackButton } from '@/components/ui/back-button';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';
import { WalletActivityRow } from '@/components/wallet/wallet-activity-row';
import {
  getMyWalletActivity,
  type WalletActivityItem,
} from '@/services/wallet/wallet-service';

export default function WalletActivityScreen() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<WalletActivityItem[]>([]);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadWalletActivity = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const activity = await getMyWalletActivity({
          includeAllTransactions: true,
        });

        if (isMounted) {
          setTransactions(activity.transactions);
          setWalletBalance(activity.balance);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load your wallet activity. Please try again.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadWalletActivity();

    return () => {
      isMounted = false;
    };
  }, [retryKey]);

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
                    Coin Activity
                  </Text>
                  <Text className="mt-0.5 text-[12px] font-medium text-[#BBAE95]">
                    Your wallet transactions
                  </Text>
                </View>
              </View>

              <View className="mb-5 min-h-[68px] flex-row items-center rounded-[24px] border border-[#8F6C35] bg-[#211F1B]/95 px-4 py-3">
                <Coins size={16} color="#F6D991" strokeWidth={2.2} />
                <Text className="ml-2 flex-1 text-[16px] font-extrabold text-[#F5EBD8]">
                  My Wallet
                </Text>
                <Text className="text-[16px] font-extrabold text-[#F6D991]">
                  {walletBalance?.toLocaleString() ?? '—'}
                  <Text className="text-[14px] font-bold text-[#F6D991]"> Coins</Text>
                </Text>
              </View>

              <View className="rounded-[26px] border border-[#78613A] bg-[#211F1B]/95 px-4 py-4 shadow-lg shadow-black">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-[18px] font-black text-[#F5EBD8]">
                    All Activity
                  </Text>
                  {!isLoading && !errorMessage && (
                    <Text className="text-[12px] font-semibold text-[#BBAE95]">
                      {transactions.length}{' '}
                      {transactions.length === 1 ? 'transaction' : 'transactions'}
                    </Text>
                  )}
                </View>

                {isLoading ? (
                  <View className="flex-row items-center px-1 py-5">
                    <ActivityIndicator size="small" color="#F6D991" />
                    <Text className="ml-2.5 text-[12px] font-medium text-[#BBAE95]">
                      Loading your wallet activity...
                    </Text>
                  </View>
                ) : errorMessage ? (
                  <View className="items-start px-1 py-4">
                    <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                      {errorMessage}
                    </Text>
                    <Pressable
                      onPress={() => setRetryKey((key) => key + 1)}
                      accessibilityRole="button"
                      className="mt-3 rounded-full border border-[#8F6426] bg-[#CFA65A] px-4 py-2 active:bg-[#B98A3F]"
                    >
                      <Text className="text-[13px] font-extrabold text-[#17140E]">
                        Try again
                      </Text>
                    </Pressable>
                  </View>
                ) : transactions.length === 0 ? (
                  <View className="items-center px-3 py-6">
                    <Text className="text-[14px] font-bold text-[#F5EBD8]">
                      No coin activity yet
                    </Text>
                    <Text className="mt-1 text-center text-[12px] text-[#BBAE95]">
                      Earn or spend coins to see transactions here.
                    </Text>
                  </View>
                ) : (
                  transactions.map((transaction) => (
                    <WalletActivityRow
                      key={transaction.id}
                      transaction={transaction}
                    />
                  ))
                )}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}
