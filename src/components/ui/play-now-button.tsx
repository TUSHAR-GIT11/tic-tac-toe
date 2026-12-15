import { StyleSheet, Text, View } from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import Svg, {
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArcadeTheme } from '@/constants/theme';

type PlayNowButtonProps = {
  onPress: () => void;
};

export function PlayNowButton({ onPress }: PlayNowButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Play now"
      className="mb-6 h-[60px] w-[75%] max-w-[340px] self-center"
      style={({ pressed }) => [
        styles.container,
        pressed && { transform: [{ translateY: 4 }, { scale: 0.985 }] },
      ]}
    >
      <Svg
        width="100%"
        height="60"
        viewBox="0 0 360 60"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="playGoldFace" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF5D4" />
            <Stop offset="0.48" stopColor="#F4D48E" />
            <Stop offset="1" stopColor="#D4AA59" />
          </LinearGradient>
          <LinearGradient id="playGoldExtrusion" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#A9792E" />
            <Stop offset="1" stopColor="#4A3415" />
          </LinearGradient>
          <LinearGradient id="playGoldHighlight" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.12" />
            <Stop offset="0.48" stopColor="#FFFFFF" stopOpacity="0.65" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.12" />
          </LinearGradient>
        </Defs>

        <Rect
          x={5}
          y={28}
          width={350}
          height={29}
          rx={14.5}
          fill="url(#playGoldExtrusion)"
          stroke={ArcadeTheme.goldDark}
          strokeWidth={2}
        />
        <Rect
          x={5}
          y={3}
          width={350}
          height={44}
          rx={22}
          fill="url(#playGoldFace)"
          stroke={ArcadeTheme.goldBright}
          strokeWidth={2}
        />
        <Path
          d="M36 8 H324 Q340 8 346 21"
          fill="none"
          stroke="#FFF9E8"
          strokeWidth={1.5}
          strokeLinecap="round"
          opacity={0.8}
        />
        <Path
          d="M39 43 H321"
          fill="none"
          stroke="#9A6D27"
          strokeWidth={1.2}
          opacity={0.55}
        />
        <Path
          d="M42 37 C32 30 31 21 38 14 M318 37 C328 30 329 21 322 14"
          fill="none"
          stroke="#9A6D27"
          strokeWidth={1.2}
          opacity={0.8}
        />
        <Path
          d="M36 21 Q29 19 31 15 Q37 16 39 22 M34 30 Q27 28 29 24 Q35 25 37 31 M324 21 Q331 19 329 15 Q323 16 321 22 M326 30 Q333 28 331 24 Q325 25 323 31"
          fill="#9A6D27"
          opacity={0.8}
        />
        <Path
          d="M48 6 H312"
          fill="none"
          stroke="url(#playGoldHighlight)"
          strokeWidth={1}
          opacity={0.7}
        />
      </Svg>

      <View className="absolute inset-0 flex-row items-center justify-center">
        <View
          className="mr-3 h-0 w-0 border-y-[9px] border-l-[15px] border-y-transparent border-l-[#35230C]"
          style={styles.playIcon}
        />
        <Text style={styles.label}>
          Play Now
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    shadowColor: ArcadeTheme.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 14,
    elevation: 8,
  },
  label: {
    color: '#35230C',
    fontFamily: 'serif',
    fontSize: 20,
    fontWeight: '700',
  },
  playIcon: {
    shadowColor: ArcadeTheme.goldBright,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
});
