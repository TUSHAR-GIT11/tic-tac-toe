import { forwardRef, useCallback, type ComponentRef } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
} from 'react-native';
import { haptics } from '@/utils/haptics';

type HapticPressableProps = PressableProps & {
  hapticOnPress?: boolean;
};

export const HapticPressable = forwardRef<
  ComponentRef<typeof Pressable>,
  HapticPressableProps
>(function HapticPressable({ hapticOnPress = true, onPress, ...props }, ref) {
  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      if (hapticOnPress) void haptics.buttonTap();
      onPress?.(event);
    },
    [hapticOnPress, onPress]
  );

  return <Pressable {...props} ref={ref} onPress={handlePress} />;
});
