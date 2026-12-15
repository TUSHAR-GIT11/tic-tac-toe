import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Award,
  ChevronRight,
  Coins,
  Crown,
  Gift,
  LockKeyhole,
  Check,
  Sparkles,
} from 'lucide-react-native';
import { BackButton } from '@/components/ui/back-button';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { AchievementIllustration } from '@/components/wallet/achievement-illustration';
import { MysteryGiftIllustration } from '@/components/wallet/mystery-gift-illustration';
import { WinStreakIllustration } from '@/components/wallet/win-streak-illustration';
import { ArcadeTheme } from '@/constants/theme';
import {
  claimMysteryGift,
  claimMatchAchievement,
  getMatchAchievementStatus,
  getMysteryGiftStatus,
  getWinStreakRewardsStatus,
  type MatchAchievementStatus,
  type MysteryGiftStatus,
  type WinStreakRewardsStatus,
} from '@/services/wallet/wallet-service';

const achievementMilestones = [50, 100] as const;

export default function RewardsScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<MysteryGiftStatus | null>(null);
  const [achievementStatus, setAchievementStatus] =
    useState<MatchAchievementStatus | null>(null);
  const [winStreakStatus, setWinStreakStatus] =
    useState<WinStreakRewardsStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimingAchievement, setClaimingAchievement] = useState<50 | 100 | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reward, setReward] = useState<number | null>(null);
  const requestId = useRef(0);
  const isClaimingRef = useRef(false);
  const isClaimingAchievementRef = useRef(false);
  const [giftScale] = useState(() => new Animated.Value(1));
  const [celebrationScale] = useState(() => new Animated.Value(0.7));
  const [celebrationOpacity] = useState(() => new Animated.Value(0));
  const [streakScale] = useState(() => new Animated.Value(1));

  const fetchStatus = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [nextStatus, nextAchievementStatus, nextWinStreakStatus] = await Promise.all([
        getMysteryGiftStatus(),
        getMatchAchievementStatus(),
        getWinStreakRewardsStatus(),
      ]);
      if (currentRequestId === requestId.current) {
        setStatus(nextStatus);
        setAchievementStatus(nextAchievementStatus);
        setWinStreakStatus(nextWinStreakStatus);
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to load your rewards. Please try again.'
        );
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchStatus();
      return () => {
        requestId.current += 1;
      };
    }, [fetchStatus])
  );

  useEffect(() => {
    if (reward === null) {
      return;
    }

    celebrationScale.setValue(0.7);
    celebrationOpacity.setValue(0);
    const animation = Animated.parallel([
      Animated.timing(celebrationOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(celebrationScale, {
        toValue: 1,
        damping: 11,
        stiffness: 170,
        mass: 0.75,
        useNativeDriver: true,
      }),
    ]);

    animation.start();
    return () => animation.stop();
  }, [celebrationOpacity, celebrationScale, reward]);

  useEffect(() => {
    if (!winStreakStatus) return;
    streakScale.setValue(0.75);
    const animation = Animated.sequence([
      Animated.spring(streakScale, {
        toValue: 1.16,
        damping: 8,
        stiffness: 190,
        useNativeDriver: true,
      }),
      Animated.spring(streakScale, {
        toValue: 1,
        damping: 11,
        stiffness: 170,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [streakScale, winStreakStatus]);

  const handleClaim = async () => {
    if (isClaimingRef.current) {
      return;
    }

    isClaimingRef.current = true;
    setIsClaiming(true);
    setErrorMessage(null);
    setReward(null);

    try {
      const claim = await claimMysteryGift();
      if (!claim.claimed || claim.rewardAmount === null) {
        await fetchStatus();
        return;
      }

      const unlockedGifts = Math.floor(claim.completedMatches / 10);
      setStatus({
        completedMatches: claim.completedMatches,
        progress: claim.progress,
        unlockedGifts,
        claimedGifts: unlockedGifts - claim.availableGifts,
        availableGifts: claim.availableGifts,
        matchesUntilNextGift:
          claim.availableGifts > 0
            ? 0
            : claim.progress === 0
              ? 10
              : 10 - claim.progress,
      });
      setReward(claim.rewardAmount);
      Animated.sequence([
        Animated.timing(giftScale, {
          toValue: 0.82,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.spring(giftScale, {
          toValue: 1.14,
          useNativeDriver: true,
          speed: 18,
          bounciness: 9,
        }),
        Animated.timing(giftScale, {
          toValue: 1,
          duration: 130,
          useNativeDriver: true,
        }),
      ]).start();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to claim your Mystery Gift. Please try again.'
      );
    } finally {
      isClaimingRef.current = false;
      setIsClaiming(false);
    }
  };

  const handleAchievementClaim = async (milestoneMatches: 50 | 100) => {
    if (isClaimingAchievementRef.current) {
      return;
    }

    isClaimingAchievementRef.current = true;
    setClaimingAchievement(milestoneMatches);
    setErrorMessage(null);

    try {
      const claim = await claimMatchAchievement(milestoneMatches);
      if (!claim.claimed || claim.rewardAmount === null) {
        await fetchStatus();
        return;
      }

      setAchievementStatus((current) =>
        current
          ? {
              ...current,
              achievements: current.achievements.map((achievement) =>
                achievement.milestoneMatches === milestoneMatches
                  ? { ...achievement, unlocked: true, claimed: true }
                  : achievement
              ),
            }
          : current
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to claim this achievement. Please try again.'
      );
    } finally {
      isClaimingAchievementRef.current = false;
      setClaimingAchievement(null);
    }
  };

  const canClaim = Boolean(status && status.availableGifts > 0);

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View className="flex-1" style={{ backgroundColor: ArcadeTheme.background }}>
        <HomeThemeBackground />
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-xl flex-1 self-center px-5 pb-8 pt-5">
            <View className="flex-row items-start">
              <BackButton
                compact
                onPress={() => router.back()}
                accessibilityLabel="Back to home"
              />
              <View className="flex-1 items-center px-2">
                <Crown size={24} color="#F6D991" strokeWidth={2.2} />
                <Text className="mt-1 text-center text-[22px] font-black text-[#F5EBD8]">
                  Rewards Center
                </Text>
                <Text className="mt-1 text-center text-[11px] font-medium text-[#BBAE95]">
                  Play matches and earn exciting rewards!
                </Text>
              </View>
              <View className="h-9 w-9" />
            </View>

            <View className="mt-5 rounded-[20px] bg-[#73451D] pb-1.5 shadow-lg shadow-[#D78A36]">
              <View className="rounded-[19px] border-2 border-[#E4AD55] bg-[#211A1C]/95 p-3">
                {(() => {
                  const wins = winStreakStatus?.currentWins ?? 0;
                  const nextMilestone = [3, 5, 10].find((milestone) => wins < milestone);
                  const progress = nextMilestone
                    ? Math.min(wins / nextMilestone, 1)
                    : 1;
                  return (
                    <>
                      <View className="flex-row items-center">
                        <Animated.View
                          className="mr-2 h-[104px] w-[98px] items-center justify-center"
                          style={{ transform: [{ scale: streakScale }] }}
                        >
                          <WinStreakIllustration />
                        </Animated.View>
                        <View className="flex-1">
                          <View className="flex-row items-center">
                            <Text className="flex-1 text-[15px] font-black text-[#F5EBD8]">
                              Win Streak Rewards
                            </Text>
                            <View className="rounded-full border border-[#E4AD55]/70 bg-[#5A3D1D] px-2 py-1">
                              <Text className="text-[10px] font-black text-[#F6D991]">
                                {wins} wins
                              </Text>
                            </View>
                          </View>
                          <Text className="mt-1 text-[10px] font-medium leading-[13px] text-[#C7BBA8]">
                            {nextMilestone
                              ? `${Math.max(nextMilestone - wins, 0)} more win${nextMilestone - wins === 1 ? '' : 's'} to your next reward`
                              : 'All streak milestones reached! Start a new streak to earn them again.'}
                          </Text>
                          <View className="mt-2 h-2 overflow-hidden rounded-full bg-[#4B3A27]">
                            <View
                              className="h-full rounded-full bg-[#E4AD55]"
                              style={{ width: `${progress * 100}%` }}
                            />
                          </View>
                        </View>
                      </View>
                      <View className="mt-2 flex-row">
                        {[{ wins: 3, coins: 25 }, { wins: 5, coins: 50 }, { wins: 10, coins: 100 }].map((item) => {
                          const claimed = Boolean(winStreakStatus?.rewardedMilestones.includes(item.wins));
                          const unlocked = wins >= item.wins;
                          return (
                            <View key={item.wins} className="mr-2 flex-1 rounded-xl border border-[#78613A] bg-[#171514] px-2 py-2.5">
                              {claimed ? <Check size={15} color="#E4AD55" /> : unlocked ? <Sparkles size={15} color="#E4AD55" /> : <LockKeyhole size={15} color="#8E806D" />}
                              <Text className="mt-1 text-[12px] font-black text-[#F5EBD8]">{item.wins} wins</Text>
                              <Text className="mt-0.5 text-[11px] font-bold text-[#F6D991]">+{item.coins} coins</Text>
                              <Text className="mt-1 text-[9px] font-bold uppercase tracking-[0.6px] text-[#BBAE95]">
                                {claimed ? 'Claimed' : unlocked ? 'Unlocked' : 'Locked'}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </>
                  );
                })()}
              </View>
            </View>

            <View className="mt-8 rounded-[20px] bg-[#73451D] pb-1.5 shadow-lg shadow-[#D78A36]">
              <View className="rounded-[19px] border-2 border-[#E4AD55] bg-[#211A1C]/95 p-3">
                <View className="flex-row items-center">
                  <Animated.View
                    className="mr-2 h-[104px] w-[98px] items-center justify-center"
                    style={{ transform: [{ scale: giftScale }] }}
                  >
                    <MysteryGiftIllustration />
                  </Animated.View>
                  <View className="flex-1">
                    <View className="flex-row items-center">
                      <Text
                        className="flex-1 text-[15px] font-black text-[#F5EBD8]"
                        numberOfLines={1}
                      >
                        Mystery Gift Box
                      </Text>
                    </View>
                    <Text className="mt-1 text-[10px] font-medium leading-[13px] text-[#C7BBA8]">
                      Earn a mysterious gift every 10 completed AI or Online matches.
                    </Text>
                    {!status && isLoading ? (
                      <Text className="mt-2 text-[10px] font-medium text-[#BBAE95]">
                        Loading gift progress…
                      </Text>
                    ) : null}
                    <View
                      className={`mt-2 rounded-[11px] pb-[3px] ${
                        canClaim ? 'bg-[#8B531C]' : 'bg-[#3B3328]'
                      }`}
                    >
                      <Pressable
                        onPress={() => void handleClaim()}
                        disabled={
                          !canClaim ||
                          isLoading ||
                          isClaiming ||
                          claimingAchievement !== null
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Claim mystery gift now"
                        className={`min-h-[34px] flex-row items-center justify-center rounded-[11px] border ${
                          canClaim
                            ? 'border-[#FFF0B4] bg-[#E8AD43] active:bg-[#D69430]'
                            : 'border-[#65563D] bg-[#51442F]'
                        }`}
                      >
                        {isClaiming ? (
                          <ActivityIndicator size="small" color="#281A0C" />
                        ) : (
                          <>
                            <Gift
                              size={14}
                              color={canClaim ? '#2C1A09' : '#B4A17D'}
                              strokeWidth={2.6}
                            />
                            <Text
                              className={`mx-1.5 text-[10px] font-black uppercase tracking-[1px] ${
                                canClaim ? 'text-[#2C1A09]' : 'text-[#B4A17D]'
                              }`}
                            >
                              Claim Now
                            </Text>
                            <ChevronRight
                              size={14}
                              color={canClaim ? '#2C1A09' : '#B4A17D'}
                              strokeWidth={2.8}
                            />
                          </>
                        )}
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            <View className="mt-5 rounded-[20px] bg-[#73451D] pb-1.5 shadow-lg shadow-[#D78A36]">
              <View className="rounded-[19px] border-2 border-[#E4AD55] bg-[#211A1C]/95 p-3">
                <View className="flex-row items-center">
                  <View className="mr-2 h-[174px] w-[86px] items-center justify-center">
                    <AchievementIllustration />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center">
                      <Award size={17} color="#F6D991" strokeWidth={2.4} />
                      <Text className="ml-1.5 flex-1 text-[14px] font-black text-[#F5EBD8]">
                        Achievement Rewards
                      </Text>
                    </View>
                    <Text className="mt-1 text-[10px] font-medium leading-[13px] text-[#C7BBA8]">
                      Complete match milestones and earn coins.
                    </Text>

                    {achievementMilestones.map((milestoneMatches, index) => {
                      const achievement = achievementStatus?.achievements.find(
                        (item) => item.milestoneMatches === milestoneMatches
                      );
                      const rewardAmount = milestoneMatches === 50 ? 100 : 250;
                      const progress = Math.min(
                        (achievementStatus?.completedMatches ?? 0) /
                          milestoneMatches,
                        1
                      );
                      const isUnlocked = achievement?.unlocked ?? false;
                      const isClaimed = achievement?.claimed ?? false;
                      const isActiveClaim =
                        claimingAchievement === milestoneMatches;

                      return (
                        <View
                          key={milestoneMatches}
                          className={`mt-2 ${
                            index > 0
                              ? 'border-t border-[#78613A]/70 pt-2'
                              : ''
                          }`}
                        >
                          <View className="flex-row items-center justify-between">
                            <Text
                              className="flex-1 text-[11px] font-extrabold text-[#F5EBD8]"
                              numberOfLines={1}
                            >
                              {milestoneMatches} Matches
                            </Text>
                            <Text
                              className={`ml-1 text-[9px] font-black uppercase tracking-[0.7px] ${
                                isClaimed
                                  ? 'text-[#A8D49B]'
                                  : isUnlocked
                                    ? 'text-[#F6D991]'
                                    : 'text-[#BBAE95]'
                              }`}
                            >
                              {isClaimed
                                ? 'Claimed'
                                : isUnlocked
                                  ? 'Unlocked'
                                  : 'Locked'}
                            </Text>
                          </View>
                          <Text className="mt-0.5 text-[10px] font-semibold text-[#F6D991]">
                            {rewardAmount} Coins
                          </Text>
                          <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#4A3A29]">
                            <View
                              className="h-full rounded-full bg-[#E8AD43]"
                              style={{ width: `${progress * 100}%` }}
                            />
                          </View>
                          <View className="mt-1 flex-row items-center justify-between">
                            <Text className="text-[9px] font-semibold text-[#BBAE95]">
                              {Math.min(
                                achievementStatus?.completedMatches ?? 0,
                                milestoneMatches
                              )}{' '}
                              / {milestoneMatches}
                            </Text>
                            <View
                              className={`rounded-[9px] pb-[2px] ${
                                isUnlocked && !isClaimed
                                  ? 'bg-[#8B531C]'
                                  : 'bg-[#3B3328]'
                              }`}
                            >
                              <Pressable
                                onPress={() =>
                                  void handleAchievementClaim(milestoneMatches)
                                }
                                disabled={
                                  !isUnlocked ||
                                  isClaimed ||
                                  isLoading ||
                                  isClaiming ||
                                  isActiveClaim ||
                                  claimingAchievement !== null
                                }
                                accessibilityRole="button"
                                accessibilityLabel={
                                  isClaimed
                                    ? `${milestoneMatches}-match reward claimed`
                                    : `Claim ${milestoneMatches}-match reward`
                                }
                                className={`min-h-[27px] min-w-[78px] flex-row items-center justify-center rounded-[9px] border px-2 ${
                                  isUnlocked && !isClaimed
                                    ? 'border-[#FFF0B4] bg-[#E8AD43] active:bg-[#D69430]'
                                    : 'border-[#65563D] bg-[#51442F]'
                                }`}
                              >
                                {isActiveClaim ? (
                                  <ActivityIndicator
                                    size="small"
                                    color="#281A0C"
                                  />
                                ) : (
                                  <Text
                                    className={`text-[9px] font-black uppercase tracking-[0.8px] ${
                                      isUnlocked && !isClaimed
                                        ? 'text-[#2C1A09]'
                                        : isClaimed
                                          ? 'text-[#A8D49B]'
                                          : 'text-[#B4A17D]'
                                    }`}
                                  >
                                    {isClaimed
                                      ? 'Claimed'
                                      : isUnlocked
                                        ? 'Claim'
                                        : 'Locked'}
                                  </Text>
                                )}
                              </Pressable>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            </View>

            {errorMessage && (
              <View className="mt-3 flex-row items-center justify-between rounded-xl border border-[#8A5E43] bg-[#2D2218] px-3 py-2">
                <Text className="mr-3 flex-1 text-[11px] text-[#F3D2C0]">
                  {errorMessage}
                </Text>
                <Pressable
                  onPress={() => void fetchStatus()}
                  accessibilityRole="button"
                  className="rounded-full border border-[#CFA65A] px-3 py-1"
                >
                  <Text className="text-[11px] font-extrabold text-[#F6D991]">
                    Retry
                  </Text>
                </Pressable>
              </View>
            )}

          </View>
        </ScrollView>

        <Modal
          visible={reward !== null}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setReward(null)}
        >
          <View
            className="flex-1 items-center justify-center px-6"
            style={{ backgroundColor: 'rgba(10, 8, 6, 0.84)' }}
            accessibilityViewIsModal
          >
            <Animated.View
              className="w-full max-w-[350px]"
              style={{
                opacity: celebrationOpacity,
                transform: [{ scale: celebrationScale }],
              }}
            >
              <View className="rounded-[30px] bg-[#8D581D] pb-1.5 shadow-2xl shadow-[#E6A93C]">
                <View className="relative items-center overflow-hidden rounded-[29px] border-[3px] border-[#FFE39A] bg-[#211A17] px-5 pb-6 pt-5">
                  <View className="absolute -right-10 -top-10 h-36 w-36 rounded-full border-[14px] border-[#E8AC42]/10" />
                  <View className="absolute -bottom-16 -left-10 h-36 w-36 rounded-full border-[14px] border-[#AA54DB]/10" />

                  <View className="flex-row items-center">
                    <Sparkles size={16} color="#FFE69B" strokeWidth={2.6} />
                    <Text className="mx-2 text-[10px] font-black uppercase tracking-[2px] text-[#F6D991]">
                      Mystery Gift Opened
                    </Text>
                    <Sparkles size={16} color="#FFE69B" strokeWidth={2.6} />
                  </View>

                  <View className="relative mt-5 h-[132px] w-[132px] items-center justify-center">
                    <View className="absolute bottom-1 h-[25px] w-[108px] rounded-full border border-[#F7D477]/30 bg-[#C78C2C]/20" />
                    <View className="absolute top-2 h-[112px] w-[112px] rounded-full border border-[#FFE9A7]/25" />
                    <View className="absolute top-4 h-[92px] w-[92px] rounded-full bg-[#895018] shadow-lg shadow-[#E9A72D]" />
                    <View className="h-[92px] w-[92px] items-center justify-center rounded-full border-[5px] border-[#FFF0A3] bg-[#E6AA35] shadow-lg shadow-[#E9A72D]">
                      <View className="absolute inset-[6px] items-center justify-center rounded-full border-2 border-[#B8771D]" />
                      <Coins size={46} color="#FFF4C3" strokeWidth={2.4} />
                      <View className="absolute right-4 top-4 h-2.5 w-2.5 rounded-full bg-white/80" />
                    </View>
                    <Sparkles
                      size={22}
                      color="#FFE28A"
                      strokeWidth={2.2}
                      style={{ position: 'absolute', top: 0, right: 3 }}
                    />
                    <Sparkles
                      size={17}
                      color="#E5A9FF"
                      strokeWidth={2.2}
                      style={{ position: 'absolute', left: 0, bottom: 21 }}
                    />
                  </View>

                  <Text className="mt-3 text-center text-[13px] font-extrabold uppercase tracking-[1.5px] text-[#CBBBA1]">
                    You received
                  </Text>
                  <Text className="mt-1 text-center text-[38px] font-black text-[#FFE28A]">
                    +{reward} Coins
                  </Text>
                  <Text className="mt-1 text-center text-[11px] font-semibold text-[#BBAE95]">
                    Added to your wallet
                  </Text>
                </View>

                <View className="mx-1 mt-1.5 rounded-[17px] bg-[#754414] pb-1">
                  <Pressable
                    onPress={() => setReward(null)}
                    accessibilityRole="button"
                    className="h-[48px] flex-row items-center justify-center rounded-[17px] border-2 border-[#FFF0B4] bg-[#E8AD43] active:bg-[#D69430]"
                  >
                    <Text className="mr-2 text-[12px] font-black uppercase tracking-[1.5px] text-[#29190A]">
                      Collect Reward
                    </Text>
                    <ChevronRight
                      size={17}
                      color="#29190A"
                      strokeWidth={2.8}
                    />
                  </Pressable>
                </View>
              </View>
            </Animated.View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}
