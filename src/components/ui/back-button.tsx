import { ArrowLeft } from 'lucide-react-native';
import { Pressable } from 'react-native';

type BackButtonProps = {
  onPress: () => void;
  accessibilityLabel?: string;
};

export function BackButton({
  onPress,
  accessibilityLabel = 'Back',
}: BackButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#F3DEB2] shadow-md shadow-[#2A160D] active:scale-95 active:bg-[#E5C58D]"
    >
      <ArrowLeft size={22} color="#704827" strokeWidth={2.5} />
    </Pressable>
  );
}
