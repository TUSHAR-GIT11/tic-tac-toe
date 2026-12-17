import { Alert, Share, Text, View } from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { ChevronRight, Share2 } from 'lucide-react-native';

const legacyShareMessage =
  '🎮 I’m playing Tic Tac Showdown!\n\nThink you can beat me? Challenge me in Tic-Tac-Toe!';

const shareMessage = legacyShareMessage.replace('Tic Tac Showdown', 'XO Quest');

export function ShareGameButton() {
  const handleShare = async () => {
    try {
      await Share.share({
        message: shareMessage,
        title: 'XO Quest',
      });
    } catch (error) {
      Alert.alert(
        'Unable to share',
        error instanceof Error
          ? error.message
          : 'Could not open the share options. Please try again.'
      );
    }
  };

  return (
    <Pressable
      onPress={() => void handleShare()}
      accessibilityRole="button"
      accessibilityLabel="Share XO Quest"
      className="mb-3 min-h-[72px] flex-row items-center rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 px-4 active:bg-[#2D2922]"
    >
      <View className="h-10 w-10 items-center justify-center rounded-[14px] border border-[#8F6C35] bg-[#29251C]">
        <Share2 size={20} color="#F6D991" strokeWidth={2.1} />
      </View>
      <Text className="ml-3 flex-1 text-[15px] font-extrabold text-[#F5EBD8]">
        Share XO Quest
      </Text>
      <ChevronRight size={19} color="#F6D991" />
    </Pressable>
  );
}
