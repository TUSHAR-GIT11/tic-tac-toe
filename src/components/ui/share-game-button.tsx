import { Alert, Pressable, Share } from 'react-native';
import { Share2 } from 'lucide-react-native';

const shareMessage =
  '🎮 I’m playing Tic Tac Showdown!\n\nThink you can beat me? Challenge me in Tic-Tac-Toe!';

export function ShareGameButton() {
  const handleShare = async () => {
    try {
      await Share.share({
        message: shareMessage,
        title: 'Tic Tac Showdown',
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
      accessibilityLabel="Share Tic Tac Showdown"
      hitSlop={6}
      className="h-10 w-10 items-center justify-center rounded-[12px] border-2 border-[#F6D991] bg-[#211A11]/95 active:bg-[#332A1B]"
      style={{
        shadowColor: '#F6D991',
        shadowOpacity: 0.65,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 0 },
        elevation: 8,
      }}
    >
      <Share2 size={19} color="#F6D991" strokeWidth={2.3} />
    </Pressable>
  );
}
