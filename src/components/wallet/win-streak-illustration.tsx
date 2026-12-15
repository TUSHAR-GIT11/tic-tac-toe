import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export function WinStreakIllustration() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 140 140">
      <Defs>
        <RadialGradient id="streak-glow" cx="70" cy="68" r="66">
          <Stop offset="0%" stopColor="#FFF6BD" stopOpacity="0.72" />
          <Stop offset="38%" stopColor="#FFB52E" stopOpacity="0.3" />
          <Stop offset="100%" stopColor="#EF5B18" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="streak-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFF9C8" />
          <Stop offset="28%" stopColor="#FFE477" />
          <Stop offset="66%" stopColor="#F6AE24" />
          <Stop offset="100%" stopColor="#C85A0E" />
        </LinearGradient>
        <LinearGradient id="streak-flame" x1="15%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0%" stopColor="#FFF8B8" />
          <Stop offset="34%" stopColor="#FFC13C" />
          <Stop offset="72%" stopColor="#F4771B" />
          <Stop offset="100%" stopColor="#B83216" />
        </LinearGradient>
        <LinearGradient id="streak-inner-flame" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFDE0" />
          <Stop offset="55%" stopColor="#FFE776" />
          <Stop offset="100%" stopColor="#FF9A20" />
        </LinearGradient>
      </Defs>

      <Ellipse cx="70" cy="70" rx="66" ry="66" fill="url(#streak-glow)" />
      <Ellipse cx="70" cy="124" rx="35" ry="7" fill="#17100A" opacity="0.7" />
      <Ellipse cx="70" cy="122" rx="27" ry="5" fill="#E99A1E" opacity="0.45" />

      <Path
        d="M70 12 C63 29 44 38 38 57 C29 84 47 106 70 109 C94 107 112 88 104 64 C99 48 86 39 83 23 C77 30 74 36 73 43 C67 34 68 23 70 12 Z"
        fill="#6F2818"
        stroke="#FFE28A"
        strokeWidth="2"
        transform="translate(0 4)"
      />
      <Path
        d="M70 12 C63 29 44 38 38 57 C29 84 47 106 70 109 C94 107 112 88 104 64 C99 48 86 39 83 23 C77 30 74 36 73 43 C67 34 68 23 70 12 Z"
        fill="url(#streak-flame)"
        stroke="#FFF0A0"
        strokeWidth="2"
      />
      <Path
        d="M70 48 C65 60 54 67 54 80 C54 92 61 99 71 100 C82 98 88 89 85 78 C83 69 75 63 75 54 C72 58 70 61 69 65 C67 58 68 53 70 48 Z"
        fill="url(#streak-inner-flame)"
        stroke="#FFFCE0"
        strokeWidth="1.5"
      />
      <Path
        d="M73 67 L61 83 L69 83 L66 94 L80 76 L72 77 Z"
        fill="#C95612"
        stroke="#FFF6BD"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <Path
        d="M73 67 L61 83 L69 83 L66 94 L80 76 L72 77 Z"
        fill="url(#streak-gold)"
        opacity="0.9"
      />

      <Path
        d="M36 100 C44 112 56 118 70 119 C84 118 96 112 104 100 L112 108 C102 123 88 130 70 131 C52 130 38 123 28 108 Z"
        fill="url(#streak-gold)"
        stroke="#FFF0A0"
        strokeWidth="1.8"
      />
      <Path
        d="M39 103 C48 113 58 117 70 118 C82 117 92 113 101 103"
        fill="none"
        stroke="#FFFCE0"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.8"
      />
      <Path
        d="M30 43 L32 49 L38 51 L32 53 L30 59 L28 53 L22 51 L28 49 Z"
        fill="#FFF3A6"
      />
      <Path
        d="M108 52 L110 58 L116 60 L110 62 L108 68 L106 62 L100 60 L106 58 Z"
        fill="#FFE27B"
      />
      <Ellipse cx="96" cy="31" rx="2.5" ry="3.3" fill="#FFFCE1" />
    </Svg>
  );
}
