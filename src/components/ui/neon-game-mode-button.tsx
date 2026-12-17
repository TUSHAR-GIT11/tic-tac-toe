import { Bot, Globe, UsersRound } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import Svg, { Path, Polygon } from 'react-native-svg';

type NeonGameModeButtonProps = {
  label: string;
  icon: 'bot' | 'users' | 'globe';
  onPress: () => void;
};

const icons = {
  bot: Bot,
  users: UsersRound,
  globe: Globe,
};

export function NeonGameModeButton({
  label,
  icon,
  onPress,
}: NeonGameModeButtonProps) {
  const Icon = icons[icon];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label.replace('\n', ' ')}
      style={({ pressed }) => [
        styles.button,
        pressed && { transform: [{ translateY: 3 }, { scale: 0.97 }] },
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 120 100"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Polygon
          points="11,20 109,20 117,28 111,92 104,98 12,98 5,91 1,28"
          fill="#101044"
          stroke="#087CB8"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <Polygon
          points="11,4 109,4 118,14 112,73 104,83 12,83 4,75 1,14"
          fill="#080B27"
          stroke="#00DFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <Path
          d="M14 8 H106 L113 15"
          fill="none"
          stroke="#75F5FF"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity={0.75}
        />
        <Path
          d="M15 80 H102 L108 73"
          fill="none"
          stroke="#075184"
          strokeWidth="1.5"
        />
      </Svg>

      <View style={styles.content}>
        <Icon size={31} color="#23E8FF" strokeWidth={2.2} />
        <Text numberOfLines={2} style={styles.label}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    shadowColor: '#00DFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 9,
    elevation: 7,
  },
  content: {
    position: 'absolute',
    top: 8,
    right: 3,
    bottom: 17,
    left: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: 4,
    color: '#E8FDFF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 11,
    letterSpacing: 0.6,
    textAlign: 'center',
    textShadowColor: '#00DFFF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 5,
  },
});
