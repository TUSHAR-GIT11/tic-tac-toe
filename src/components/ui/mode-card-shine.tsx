import { useEffect, useState } from 'react';
import { Animated } from 'react-native';

type ModeCardShineProps = {
  delay?: number;
};

export function ModeCardShine({ delay = 0 }: ModeCardShineProps) {
  const [shine] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.sequence([
      Animated.delay(delay),
      Animated.loop(
        Animated.sequence([
          Animated.timing(shine, {
            toValue: 1,
            duration: 2600,
            useNativeDriver: true,
          }),
          Animated.timing(shine, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.delay(6000),
        ])
      ),
    ]);

    animation.start();
    return () => animation.stop();
  }, [delay, shine]);

  return (
    <Animated.View
      pointerEvents="none"
      className="absolute -left-20 -top-6 h-32 w-9 bg-white"
      style={{
        opacity: shine.interpolate({
          inputRange: [0, 0.15, 0.85, 1],
          outputRange: [0, 0.18, 0.18, 0],
        }),
        transform: [
          {
            translateX: shine.interpolate({
              inputRange: [0, 1],
              outputRange: [-100, 650],
            }),
          },
          { rotate: '20deg' },
        ],
      }}
    />
  );
}
