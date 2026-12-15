import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export function AchievementIllustration() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 140 140">
      <Defs>
        <RadialGradient id="achievement-glow" cx="70" cy="68" r="65">
          <Stop offset="0%" stopColor="#FFF4B0" stopOpacity="0.62" />
          <Stop offset="42%" stopColor="#F5B830" stopOpacity="0.25" />
          <Stop offset="100%" stopColor="#D87512" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="achievement-cup" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFF9C8" />
          <Stop offset="26%" stopColor="#FFE477" />
          <Stop offset="62%" stopColor="#F6AE24" />
          <Stop offset="100%" stopColor="#D66B0D" />
        </LinearGradient>
        <LinearGradient id="achievement-side" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#F7C64B" />
          <Stop offset="100%" stopColor="#B84F0B" />
        </LinearGradient>
        <LinearGradient id="achievement-ribbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFF3AD" />
          <Stop offset="44%" stopColor="#E7A72A" />
          <Stop offset="100%" stopColor="#9F4A14" />
        </LinearGradient>
      </Defs>

      <Ellipse cx="70" cy="70" rx="65" ry="64" fill="url(#achievement-glow)" />
      <Ellipse cx="70" cy="125" rx="36" ry="7" fill="#17100A" opacity="0.65" />
      <Ellipse cx="70" cy="123" rx="28" ry="5" fill="#E99A1E" opacity="0.38" />

      <Path
        d="M43 34 H97 L93 63 C91 82 82 93 70 97 C58 93 49 82 47 63 Z"
        fill="url(#achievement-cup)"
        stroke="#FFF0A0"
        strokeWidth="2"
      />
      <Path
        d="M70 35 H97 L93 63 C91 82 82 93 70 97 Z"
        fill="url(#achievement-side)"
        opacity="0.78"
      />
      <Path
        d="M44 42 C31 39 25 43 29 55 C32 65 39 70 49 70"
        fill="none"
        stroke="url(#achievement-cup)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <Path
        d="M96 42 C109 39 115 43 111 55 C108 65 101 70 91 70"
        fill="none"
        stroke="url(#achievement-side)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <Path
        d="M48 38 H92 M51 58 C53 77 61 85 70 88"
        fill="none"
        stroke="#FFFCE0"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <Polygon
        points="70,48 74,58 85,59 77,66 79,77 70,71 61,77 63,66 55,59 66,58"
        fill="#FFFCE0"
        stroke="#E8A72A"
        strokeWidth="1.5"
      />

      <Path
        d="M64 96 L76 96 L79 108 L61 108 Z"
        fill="url(#achievement-side)"
        stroke="#FFE79A"
        strokeWidth="1.5"
      />
      <Polygon
        points="61,107 79,107 88,116 52,116"
        fill="url(#achievement-cup)"
        stroke="#FFF0A0"
        strokeWidth="1.5"
      />
      <Path
        d="M54 116 H86 L92 123 H48 Z"
        fill="#B95D13"
        stroke="#F7C64B"
        strokeWidth="1.5"
      />
      <Path
        d="M62 110 L54 132 L67 125 L70 116 Z"
        fill="url(#achievement-ribbon)"
        stroke="#FFF0A0"
        strokeWidth="1"
      />
      <Path
        d="M78 110 L86 132 L73 125 L70 116 Z"
        fill="#C65B13"
        stroke="#FFE48A"
        strokeWidth="1"
      />

      <Path
        d="M20 29 L22 35 L28 37 L22 39 L20 45 L18 39 L12 37 L18 35 Z"
        fill="#FFF3A6"
      />
      <Path
        d="M117 78 L119 83 L124 85 L119 87 L117 92 L115 87 L110 85 L115 83 Z"
        fill="#FFE27B"
      />
      <Ellipse cx="108" cy="30" rx="2.4" ry="3.2" fill="#FFFCE1" />
    </Svg>
  );
}
