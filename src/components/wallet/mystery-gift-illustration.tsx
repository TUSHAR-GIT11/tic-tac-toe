import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

export function MysteryGiftIllustration() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 140 140">
      <Defs>
        <RadialGradient id="gift-glow" cx="70" cy="73" r="67">
          <Stop offset="0%" stopColor="#FFF1A3" stopOpacity="0.72" />
          <Stop offset="35%" stopColor="#FFB52E" stopOpacity="0.32" />
          <Stop offset="72%" stopColor="#FF821D" stopOpacity="0.12" />
          <Stop offset="100%" stopColor="#FF821D" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="gift-face-left" x1="0%" y1="0%" x2="95%" y2="100%">
          <Stop offset="0%" stopColor="#E66BFF" />
          <Stop offset="38%" stopColor="#B33DEB" />
          <Stop offset="100%" stopColor="#5E1C9F" />
        </LinearGradient>
        <LinearGradient id="gift-face-right" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#A741E8" />
          <Stop offset="45%" stopColor="#6B21B5" />
          <Stop offset="100%" stopColor="#35105F" />
        </LinearGradient>
        <LinearGradient id="gift-panel-left" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#F4B1FF" stopOpacity="0.22" />
          <Stop offset="100%" stopColor="#7E2CC0" stopOpacity="0.02" />
        </LinearGradient>
        <LinearGradient id="gift-panel-right" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#D080FF" stopOpacity="0.18" />
          <Stop offset="100%" stopColor="#17072F" stopOpacity="0.18" />
        </LinearGradient>
        <LinearGradient id="gift-lid-top" x1="12%" y1="0%" x2="85%" y2="100%">
          <Stop offset="0%" stopColor="#F4B1FF" />
          <Stop offset="28%" stopColor="#B650E8" />
          <Stop offset="100%" stopColor="#7221B5" />
        </LinearGradient>
        <LinearGradient id="gift-lid-side" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#C14DEB" />
          <Stop offset="100%" stopColor="#691CA8" />
        </LinearGradient>
        <LinearGradient id="gift-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFF9C8" />
          <Stop offset="24%" stopColor="#FFE477" />
          <Stop offset="58%" stopColor="#FFC02E" />
          <Stop offset="100%" stopColor="#E87913" />
        </LinearGradient>
        <LinearGradient id="gift-gold-shadow" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#D87512" />
          <Stop offset="38%" stopColor="#FFC744" />
          <Stop offset="68%" stopColor="#FFF1A1" />
          <Stop offset="100%" stopColor="#E48A16" />
        </LinearGradient>
        <LinearGradient id="gift-bow" x1="0%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0%" stopColor="#FFF7BB" />
          <Stop offset="30%" stopColor="#FFD956" />
          <Stop offset="70%" stopColor="#FFA91F" />
          <Stop offset="100%" stopColor="#D97013" />
        </LinearGradient>
      </Defs>

      <Ellipse cx="70" cy="71" rx="66" ry="64" fill="url(#gift-glow)" />
      <Ellipse cx="74" cy="122" rx="35" ry="7" fill="#190729" opacity="0.68" />
      <Ellipse cx="71" cy="121" rx="34" ry="6" fill="#FF9D21" opacity="0.4" />
      <Ellipse cx="70" cy="122" rx="23" ry="3" fill="#FFF2A2" opacity="0.38" />

      <Polygon
        points="32,58 70,75 112,58 112,103 70,123 32,103"
        fill="#230A3B"
        opacity="0.86"
      />
      <Polygon
        points="28,52 66,68 66,116 28,96"
        fill="url(#gift-face-left)"
        stroke="#F8CA66"
        strokeWidth="2"
      />
      <Polygon
        points="66,68 108,52 108,98 66,116"
        fill="url(#gift-face-right)"
        stroke="#D99A42"
        strokeWidth="2"
      />
      <Path
        d="M34 60 L61 72 L61 105 L34 91 Z"
        fill="url(#gift-panel-left)"
        stroke="#F1A5FF"
        strokeWidth="0.8"
        opacity="0.75"
      />
      <Path
        d="M72 75 L102 63 L102 93 L72 106 Z"
        fill="url(#gift-panel-right)"
        stroke="#D796FF"
        strokeWidth="0.8"
        opacity="0.7"
      />
      <Path
        d="M31 57 L62 70 L62 109"
        fill="none"
        stroke="#FFD5FF"
        strokeWidth="1.6"
        opacity="0.72"
      />
      <Path
        d="M70 72 L103 59 L103 94"
        fill="none"
        stroke="#F1C4FF"
        strokeWidth="1.4"
        opacity="0.52"
      />
      <Path
        d="M29 94 L65 112 L107 94"
        fill="none"
        stroke="#3B1266"
        strokeWidth="1.4"
        opacity="0.75"
      />

      <Polygon
        points="47,60 57,64 57,111 47,106"
        fill="url(#gift-gold-shadow)"
        stroke="#FFF0A0"
        strokeWidth="0.8"
      />
      <Polygon
        points="57,64 68,60 68,111 57,116"
        fill="url(#gift-gold)"
        stroke="#FFE99A"
        strokeWidth="0.8"
      />
      <Polygon
        points="66,68 76,64 76,112 66,116"
        fill="url(#gift-gold)"
        stroke="#FFE99A"
        strokeWidth="0.8"
      />
      <Path
        d="M51 65 L51 105 M62 68 L62 108 M71 70 L71 107"
        fill="none"
        stroke="#FFF8C8"
        strokeWidth="1.2"
        opacity="0.72"
      />

      <Polygon
        points="20,45 62,27 116,46 70,66"
        fill="url(#gift-lid-top)"
        stroke="#FFD766"
        strokeWidth="1.8"
      />
      <Polygon
        points="20,45 70,66 70,82 20,59"
        fill="url(#gift-lid-side)"
        stroke="#F2AD38"
        strokeWidth="1.5"
      />
      <Polygon
        points="70,66 116,46 116,62 70,82"
        fill="#612093"
        stroke="#E49732"
        strokeWidth="1.5"
      />
      <Path
        d="M27 48 L68 65 L68 76"
        fill="none"
        stroke="#F7B4FF"
        strokeWidth="1.5"
        opacity="0.62"
      />
      <Path
        d="M21 57 L70 79 L115 59"
        fill="none"
        stroke="#FFE69A"
        strokeWidth="2.1"
      />
      <Path
        d="M22 60 L70 82 L114 62"
        fill="none"
        stroke="#7D2A9F"
        strokeWidth="1.2"
        opacity="0.8"
      />
      <Path
        d="M30 43 L61 30 L94 42"
        fill="none"
        stroke="#FFE5FF"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.72"
      />

      <Polygon
        points="55,31 64,27 75,72 66,76"
        fill="url(#gift-gold)"
        stroke="#FFF4B0"
        strokeWidth="0.9"
      />
      <Polygon
        points="20,45 28,42 77,63 70,67"
        fill="url(#gift-gold-shadow)"
        stroke="#FFF2A8"
        strokeWidth="0.8"
      />
      <Polygon
        points="70,66 77,63 116,46 116,53"
        fill="#F6B12F"
        stroke="#FFF0A0"
        strokeWidth="0.8"
      />

      <Path
        d="M65 30 C57 7 32 9 37 25 C40 36 52 38 68 39 C65 35 64 32 65 30 Z"
        fill="url(#gift-bow)"
        stroke="#FFF5B7"
        strokeWidth="2"
        transform="translate(0 2)"
        opacity="0.72"
      />
      <Path
        d="M68 30 C72 8 98 7 94 24 C91 36 79 39 64 40 C67 36 68 33 68 30 Z"
        fill="url(#gift-bow)"
        stroke="#FFE99B"
        strokeWidth="2"
        transform="translate(0 2)"
        opacity="0.72"
      />
      <Path
        d="M65 30 C57 7 32 9 37 25 C40 36 52 38 68 39 C65 35 64 32 65 30 Z"
        fill="url(#gift-bow)"
        stroke="#FFF5B7"
        strokeWidth="2"
      />
      <Path
        d="M68 30 C72 8 98 7 94 24 C91 36 79 39 64 40 C67 36 68 33 68 30 Z"
        fill="url(#gift-bow)"
        stroke="#FFE99B"
        strokeWidth="2"
      />
      <Path
        d="M42 20 C48 15 56 19 61 29"
        fill="none"
        stroke="#FFFCE0"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <Path
        d="M73 28 C78 18 86 15 91 19"
        fill="none"
        stroke="#FFF3AD"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.75"
      />
      <Path
        d="M60 38 L48 52 L59 49 L66 42"
        fill="url(#gift-gold)"
        stroke="#FFF3A9"
        strokeWidth="1.2"
      />
      <Path
        d="M71 38 L84 50 L73 48 L66 42"
        fill="#F49B20"
        stroke="#FFE99B"
        strokeWidth="1.2"
      />
      <Rect
        x="60"
        y="31"
        width="16"
        height="14"
        rx="5"
        fill="#A64C11"
        opacity="0.75"
        transform="translate(0 2)"
      />
      <Rect
        x="60"
        y="31"
        width="16"
        height="14"
        rx="5"
        fill="url(#gift-gold)"
        stroke="#FFF9C8"
        strokeWidth="1.8"
      />
      <Path
        d="M63 34 Q68 31 73 34"
        fill="none"
        stroke="#FFFDE7"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <Ellipse cx="67" cy="38" rx="2.1" ry="2.6" fill="#FFFBE0" opacity="0.82" />

      <SvgText
        x="85"
        y="101"
        fill="#3B1268"
        fontSize="30"
        fontWeight="900"
        textAnchor="middle"
      >
        ?
      </SvgText>
      <SvgText
        x="84"
        y="98"
        fill="#FFF5C1"
        fontSize="29"
        fontWeight="900"
        textAnchor="middle"
        stroke="#F4BC43"
        strokeWidth="0.7"
      >
        ?
      </SvgText>
      <Ellipse cx="27" cy="35" rx="2.2" ry="3.1" fill="#FFFCE1" />
      <Ellipse cx="103" cy="33" rx="2" ry="2.8" fill="#FFF0A2" />
      <Path
        d="M112 77 L114 82 L119 84 L114 86 L112 91 L110 86 L105 84 L110 82 Z"
        fill="#FFF1A3"
      />
      <Path
        d="M29 79 L30.5 82.5 L34 84 L30.5 85.5 L29 89 L27.5 85.5 L24 84 L27.5 82.5 Z"
        fill="#FFD65D"
      />
    </Svg>
  );
}
