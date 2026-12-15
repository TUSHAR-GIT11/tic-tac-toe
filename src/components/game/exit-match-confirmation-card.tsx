import { Modal, Text, View } from 'react-native';
import { LogOut } from 'lucide-react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';

type ExitMatchConfirmationCardProps = {
  visible: boolean;
  onResume: () => void;
  onExit: () => void;
};

export function ExitMatchConfirmationCard({
  visible,
  onResume,
  onExit,
}: ExitMatchConfirmationCardProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onResume}
    >
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: 'rgba(12, 10, 7, 0.82)' }}
        accessibilityViewIsModal
      >
        <View className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3">
          <View className="items-center rounded-[23px] border-2 border-[#CFA65A] bg-[#211F1B] px-5 pb-5 pt-6">
            <View className="mb-3 h-14 w-14 items-center justify-center rounded-full border-2 border-[#CFA65A] bg-[#29251C]">
              <LogOut size={25} color="#F6D991" strokeWidth={2.3} />
            </View>
            <Text
              accessibilityRole="header"
              className="text-center text-[25px] font-black text-[#F5EBD8]"
            >
              Exit Match?
            </Text>
            <Text className="mt-2 text-center text-sm font-medium leading-5 text-[#BBAE95]">
              Are you sure you want to exit this match?
            </Text>
          </View>

          <Pressable
            onPress={onExit}
            accessibilityRole="button"
            className="mt-3 h-12 flex-row items-center justify-center rounded-2xl border-2 border-[#B73A4D] bg-[#8F1830] active:bg-[#741329]"
          >
            <LogOut size={18} color="#FFF4E8" strokeWidth={2.3} />
            <Text className="ml-2 text-sm font-extrabold tracking-wide text-[#FFF4E8]">
              Exit Match
            </Text>
          </Pressable>

          <Pressable
            onPress={onResume}
            accessibilityRole="button"
            className="mt-2 h-11 items-center justify-center rounded-2xl border border-[#78613A] bg-[#29251C] active:bg-[#332B1D]"
          >
            <Text className="text-sm font-bold text-[#F6D991]">
              Resume Match
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
