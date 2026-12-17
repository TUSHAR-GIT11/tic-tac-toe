import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Coins, Lightbulb, LockKeyhole } from 'lucide-react-native';
import { BackButton } from '@/components/ui/back-button';
import { generateAiGameReview } from '@/services/game/game-review';
import {
  getAiGameReview,
  purchaseAiGameReview,
  type AiGameReviewAccess,
} from '@/services/wallet/wallet-service';

function errorText(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unable to load this game review. Please try again.';
}

export default function AiGameReviewScreen() {
  const router = useRouter();
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const [access, setAccess] = useState<AiGameReviewAccess | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadReview = useCallback(async () => {
    if (!gameId) {
      setErrorMessage('This game review link is invalid.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      setAccess(await getAiGameReview(gameId));
    } catch (error) {
      setErrorMessage(errorText(error));
    } finally {
      setIsLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    if (!gameId) {
      return;
    }
    let isActive = true;

    getAiGameReview(gameId)
      .then((loadedAccess) => {
        if (isActive) {
          setAccess(loadedAccess);
        }
      })
      .catch((error: unknown) => {
        if (isActive) {
          setErrorMessage(errorText(error));
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [gameId]);

  const review = useMemo(
    () =>
      access?.available && access.unlocked
        ? generateAiGameReview(access)
        : null,
    [access]
  );

  const handlePurchase = async () => {
    if (!gameId || isPurchasing) {
      return;
    }

    setIsPurchasing(true);
    setErrorMessage(null);
    try {
      const purchase = await purchaseAiGameReview(gameId);
      if (!purchase.available) {
        setAccess({
          available: false,
          unlocked: false,
          reason: 'legacy_game',
        });
      } else if (purchase.insufficientCoins) {
        setErrorMessage(
          `You need ${purchase.cost ?? 0} coins. Your balance is ${purchase.balance ?? 0}.`
        );
      } else {
        setAccess(await getAiGameReview(gameId));
      }
    } catch (error) {
      setErrorMessage(errorText(error));
    } finally {
      setIsPurchasing(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#4A2C1C]" edges={['top', 'bottom']}>
      <ImageBackground
        source={require('../../../../assets/images/login-wood-background.jpg')}
        resizeMode="cover"
        style={{ flex: 1 }}
      >
        <View
          className="flex-1"
          style={{ backgroundColor: 'rgba(37, 18, 8, 0.36)' }}
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="w-full max-w-xl flex-1 self-center px-5 pb-8 pt-5">
              <View className="mb-6 flex-row items-center">
                <BackButton
                  onPress={() => router.back()}
                  accessibilityLabel="Go back"
                />
                <View className="ml-3 flex-1">
                  <Text className="text-[23px] font-black text-[#FFF1CE]">
                    AI game review
                  </Text>
                  <Text className="mt-0.5 text-xs font-medium text-[#DEC49A]">
                    A move-by-move look at your game
                  </Text>
                </View>
              </View>

              {!gameId ? (
                <View className="rounded-[26px] border-2 border-[#B77A65] bg-[#F3D2C0] px-5 py-7">
                  <Text className="text-center text-base font-extrabold text-[#8A2F24]">
                    This game review link is invalid.
                  </Text>
                </View>
              ) : isLoading ? (
                <View className="items-center rounded-[26px] border-2 border-[#4A2A18] bg-[#F3DEB2] px-5 py-10">
                  <ActivityIndicator size="large" color="#8B5030" />
                  <Text className="mt-4 text-sm font-semibold text-[#8B6A49]">
                    Loading review details...
                  </Text>
                </View>
              ) : errorMessage && !access ? (
                <View className="rounded-[26px] border-2 border-[#B77A65] bg-[#F3D2C0] px-5 py-7">
                  <Text className="text-center text-base font-extrabold text-[#8A2F24]">
                    Review unavailable
                  </Text>
                  <Text className="mt-2 text-center text-sm text-[#8A2F24]">
                    {errorMessage}
                  </Text>
                  <Pressable
                    onPress={() => void loadReview()}
                    accessibilityRole="button"
                    className="mt-5 self-center rounded-full bg-[#8B5030] px-5 py-3"
                  >
                    <Text className="text-sm font-extrabold text-[#FFF1CE]">
                      Try again
                    </Text>
                  </Pressable>
                </View>
              ) : access && !access.available ? (
                <View className="items-center rounded-[26px] border-2 border-[#4A2A18] bg-[#F3DEB2] px-5 py-8">
                  <LockKeyhole size={28} color="#8B5030" />
                  <Text className="mt-4 text-center text-lg font-black text-[#412718]">
                    Review not available
                  </Text>
                  <Text className="mt-2 text-center text-sm leading-5 text-[#8B6A49]">
                    This game predates move and difficulty tracking, so a
                    reliable review cannot be generated.
                  </Text>
                </View>
              ) : access && !access.unlocked ? (
                <View className="rounded-[26px] border-2 border-[#4A2A18] bg-[#F3DEB2] p-5 shadow-xl shadow-[#2A160D]">
                  <View className="mb-4 h-14 w-14 items-center justify-center rounded-[18px] border border-[#C79A61] bg-[#E3C47C]">
                    <Lightbulb size={26} color="#704827" strokeWidth={2.2} />
                  </View>
                  <Text className="text-xl font-black text-[#412718]">
                    Unlock your review
                  </Text>
                  <Text className="mt-2 text-sm leading-5 text-[#8B6A49]">
                    Review the key moments from this {access.difficulty} AI
                    game. Your purchase is one-time; this review stays unlocked
                    for this game.
                  </Text>
                  <View className="mt-5 flex-row items-center justify-between rounded-2xl border border-[#C79A61] bg-[#FFF7DF] px-4 py-3">
                    <View className="flex-row items-center">
                      <Coins size={19} color="#8B6A49" />
                      <Text className="ml-2 text-sm font-bold text-[#704827]">
                        One-time cost
                      </Text>
                    </View>
                    <Text className="text-lg font-black text-[#704027]">
                      {access.cost} coins
                    </Text>
                  </View>
                  {errorMessage && (
                    <Text className="mt-3 text-sm font-semibold text-[#8A2F24]">
                      {errorMessage}
                    </Text>
                  )}
                  <Pressable
                    onPress={() => void handlePurchase()}
                    disabled={isPurchasing}
                    accessibilityRole="button"
                    className="mt-5 h-12 flex-row items-center justify-center rounded-2xl bg-[#5A7A43] active:bg-[#486235] disabled:opacity-70"
                  >
                    {isPurchasing && (
                      <ActivityIndicator
                        size="small"
                        color="#FFF1CE"
                        className="mr-2"
                      />
                    )}
                    <Text className="text-sm font-extrabold text-[#FFF1CE]">
                      {isPurchasing
                        ? 'Unlocking...'
                        : `Unlock for ${access.cost} coins`}
                    </Text>
                  </Pressable>
                </View>
              ) : review ? (
                <View className="rounded-[26px] border-2 border-[#4A2A18] bg-[#F3DEB2] p-5 shadow-xl shadow-[#2A160D]">
                  <Text className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#8B6A49]">
                    {access?.available && access.unlocked
                      ? `${access.difficulty} difficulty`
                      : 'Game review'}
                  </Text>
                  <Text className="mt-1 text-[22px] font-black text-[#412718]">
                    {review.headline}
                  </Text>
                  <Text className="mt-2 text-sm leading-5 text-[#704827]">
                    {review.summary}
                  </Text>

                  <View className="mt-5 rounded-2xl border border-[#C79A61] bg-[#FFF7DF] p-4">
                    <Text className="mb-3 text-sm font-extrabold text-[#412718]">
                      Key moments
                    </Text>
                    {review.keyMoments.map((moment, index) => (
                      <View key={`${index}-${moment}`} className="mb-2 flex-row">
                        <Text className="mr-2 font-black text-[#8B5030]">
                          {index + 1}.
                        </Text>
                        <Text className="flex-1 text-[13px] leading-5 text-[#704827]">
                          {moment}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <View className="mt-4 rounded-2xl border border-[#C79A61] bg-[#FFF7DF] p-4">
                    <Text className="mb-2 text-sm font-extrabold text-[#412718]">
                      Move history
                    </Text>
                    {review.moves.map((move, index) => (
                      <View
                        key={`${index}-${move.position}-${move.mark}`}
                        className="flex-row items-center border-t border-[#C79A61]/40 py-2"
                      >
                        <Text className="w-16 text-xs font-bold text-[#8B6A49]">
                          Move {index + 1}
                        </Text>
                        <Text
                          className={`mr-2 text-sm font-black ${
                            move.mark === 'X'
                              ? 'text-[#A23B27]'
                              : 'text-[#5A7A43]'
                          }`}
                        >
                          {move.mark}
                        </Text>
                        <Text className="text-xs font-medium text-[#704827]">
                          Row {Math.floor(move.position / 3) + 1}, column{' '}
                          {(move.position % 3) + 1}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          </ScrollView>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}
