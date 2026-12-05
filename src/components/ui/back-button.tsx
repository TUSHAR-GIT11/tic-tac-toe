import { Pressable, View } from 'react-native';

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
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm shadow-slate-400/40 active:bg-slate-50"
    >
      <View className="relative h-[19px] w-7">
        <View className="absolute left-2 top-[8px] h-[3px] w-[18px] rounded-full bg-slate-800" />
        <View className="absolute left-0 top-1 h-[3px] w-[10px] rotate-[-45deg] rounded-full bg-slate-800" />
        <View className="absolute left-0 top-3 h-[3px] w-[10px] rotate-[45deg] rounded-full bg-slate-800" />
      </View>
    </Pressable>
  );
}
