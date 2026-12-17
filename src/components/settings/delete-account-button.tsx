import { Text, View } from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { Database } from 'lucide-react-native';

type DeleteAccountButtonProps = {
  onPress: () => void;
};

export function AccountDataButton({ onPress }: DeleteAccountButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Account and data"
      className="min-h-[64px] flex-row items-center rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 px-4 active:bg-[#2D2922]"
    >
      <View className="h-10 w-10 items-center justify-center rounded-[14px] border border-[#8F6C35] bg-[#29251C]">
        <Database size={20} color="#F6D991" strokeWidth={2.1} />
      </View>
      <Text className="ml-3 flex-1 text-[15px] font-extrabold text-[#F5EBD8]">
        Account &amp; data
      </Text>
      <Text className="text-[18px] font-bold text-[#F6D991]">›</Text>
    </Pressable>
  );
}
