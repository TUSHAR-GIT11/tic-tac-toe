import { ArrowLeft } from 'lucide-react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';

type BackButtonProps = {
  onPress: () => void;
  accessibilityLabel?: string;
  compact?: boolean;
};

export function BackButton({
  onPress,
  accessibilityLabel = 'Back',
  compact = false,
}: BackButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={`items-center justify-center ${
        compact
          ? 'h-9 w-9 rounded-xl border border-[#78613A] bg-[#211F1B]/90 active:bg-[#332B1D]'
          : 'h-12 w-12 rounded-2xl border-2 border-[#4A2A18] bg-[#F3DEB2] shadow-md shadow-[#2A160D] active:scale-95 active:bg-[#E5C58D]'
      }`}
    >
      <ArrowLeft
        size={compact ? 20 : 22}
        color={compact ? '#F6D991' : '#704827'}
        strokeWidth={compact ? 2 : 2.5}
      />
    </Pressable>
  );
}
