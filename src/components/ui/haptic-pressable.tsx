import { forwardRef, useCallback, type ComponentRef } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
} from 'react-native';
import { haptics } from '@/utils/haptics';

export const HapticPressable = forwardRef<
  ComponentRef<typeof Pressable>,
  PressableProps
>(function HapticPressable({ onPress, ...props }, ref) {
  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      void haptics.buttonTap();
      onPress?.(event);
    },
    [onPress]
  );

  return <Pressable {...props} ref={ref} onPress={handlePress} />;
});
