import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

export function AiRobotIllustration() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 160 160">
      <Defs>
        <RadialGradient id="ai-robot-glow" cx="50%" cy="48%" r="58%">
          <Stop offset="0%" stopColor="#FFC94A" stopOpacity="0.5" />
          <Stop offset="55%" stopColor="#D58A1D" stopOpacity="0.18" />
          <Stop offset="100%" stopColor="#D58A1D" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="ai-robot-ring" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFF6BD" />
          <Stop offset="35%" stopColor="#FFD65A" />
          <Stop offset="72%" stopColor="#D8871D" />
          <Stop offset="100%" stopColor="#FFF0A0" />
        </LinearGradient>
        <LinearGradient id="ai-robot-shell" x1="18%" y1="0%" x2="82%" y2="100%">
          <Stop offset="0%" stopColor="#FFF9E5" />
          <Stop offset="24%" stopColor="#F5D79A" />
          <Stop offset="55%" stopColor="#D99A45" />
          <Stop offset="78%" stopColor="#A85F23" />
          <Stop offset="100%" stopColor="#FFE5A2" />
        </LinearGradient>
        <LinearGradient id="ai-robot-face" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#3B2616" />
          <Stop offset="55%" stopColor="#160F0A" />
          <Stop offset="100%" stopColor="#080604" />
        </LinearGradient>
        <RadialGradient id="ai-robot-eye" cx="35%" cy="30%" r="70%">
          <Stop offset="0%" stopColor="#FFFACB" />
          <Stop offset="45%" stopColor="#FFE36A" />
          <Stop offset="100%" stopColor="#F2A91E" />
        </RadialGradient>
      </Defs>

      <Circle cx="80" cy="79" r="77" fill="url(#ai-robot-glow)" />
      <Ellipse cx="80" cy="145" rx="43" ry="7" fill="#080604" opacity="0.7" />
      <Ellipse cx="80" cy="142" rx="31" ry="4" fill="#E9A72D" opacity="0.28" />

      <Circle
        cx="80"
        cy="79"
        r="59"
        fill="none"
        stroke="#F0A91F"
        strokeWidth="8"
        opacity="0.18"
      />
      <Circle
        cx="80"
        cy="79"
        r="59"
        fill="none"
        stroke="url(#ai-robot-ring)"
        strokeWidth="3.5"
      />
      <Path
        d="M39 54 C48 34 66 23 85 21"
        fill="none"
        stroke="#FFF4B0"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.75"
      />

      <Rect
        x="35"
        y="62"
        width="17"
        height="31"
        rx="8"
        fill="url(#ai-robot-shell)"
        stroke="#75441E"
        strokeWidth="2"
      />
      <Rect
        x="108"
        y="62"
        width="17"
        height="31"
        rx="8"
        fill="url(#ai-robot-shell)"
        stroke="#75441E"
        strokeWidth="2"
      />
      <Rect x="39" y="68" width="5" height="16" rx="2.5" fill="#FFF2BC" opacity="0.8" />
      <Rect x="116" y="68" width="5" height="16" rx="2.5" fill="#9A541D" opacity="0.8" />

      <Path
        d="M56 99 C49 102 46 109 43 117 L36 132 C34 137 39 141 44 138 L61 125 L68 115 Z"
        fill="url(#ai-robot-shell)"
        stroke="#75441E"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Path
        d="M104 99 C111 102 114 109 117 117 L124 132 C126 137 121 141 116 138 L99 125 L92 115 Z"
        fill="url(#ai-robot-shell)"
        stroke="#75441E"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Path
        d="M59 96 C54 100 52 106 51 114 L49 133 C49 139 54 142 61 142 H99 C106 142 111 139 111 133 L109 114 C108 105 105 100 99 96 Z"
        fill="url(#ai-robot-shell)"
        stroke="#75441E"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <Path
        d="M61 101 C69 105 91 105 98 101"
        fill="none"
        stroke="#FFF3C5"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.8"
      />
      <Rect
        x="64"
        y="110"
        width="32"
        height="25"
        rx="7"
        fill="url(#ai-robot-face)"
        stroke="#9A6128"
        strokeWidth="1.5"
      />
      <SvgText
        x="80"
        y="128"
        fill="#FFE27A"
        fontSize="16"
        fontWeight="bold"
        textAnchor="middle"
      >
        AI
      </SvgText>

      <Path
        d="M56 59 C56 47 65 39 77 39 H88 C100 39 108 47 108 59 V75 C108 87 100 95 88 95 H76 C64 95 56 87 56 75 Z"
        fill="url(#ai-robot-shell)"
        stroke="#704019"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Path
        d="M62 57 C62 49 68 45 77 45 H88 C97 45 102 50 102 58 V74 C102 82 97 88 88 88 H76 C67 88 62 82 62 74 Z"
        fill="url(#ai-robot-face)"
        stroke="#FFF0C0"
        strokeWidth="2.5"
      />
      <Path
        d="M66 51 C72 47 88 47 96 51"
        fill="none"
        stroke="#FFF8E3"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.8"
      />
      <Circle cx="73" cy="65" r="7" fill="#F9B821" opacity="0.2" />
      <Circle cx="90" cy="65" r="7" fill="#F9B821" opacity="0.2" />
      <Circle cx="73" cy="65" r="4.3" fill="url(#ai-robot-eye)" />
      <Circle cx="90" cy="65" r="4.3" fill="url(#ai-robot-eye)" />
      <Path
        d="M77 76 Q81.5 80 86 76"
        fill="none"
        stroke="#FFD95D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <Path
        d="M119 19 L122 27 L130 30 L122 33 L119 41 L116 33 L108 30 L116 27 Z"
        fill="url(#ai-robot-ring)"
        stroke="#FFF4B5"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <Circle cx="31" cy="48" r="2" fill="#FFE68A" />
      <Circle cx="128" cy="67" r="2" fill="#FFE68A" />
    </Svg>
  );
}
