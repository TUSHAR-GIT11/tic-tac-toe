import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

export function HomeThemeBackground() {
  const { width } = useWindowDimensions();

  return (
    <Svg
      width={width}
      height="100%"
      viewBox="0 0 390 844"
      preserveAspectRatio="none"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        <LinearGradient id="homeCharcoal" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1B1811" />
          <Stop offset="0.48" stopColor="#241E14" />
          <Stop offset="0.72" stopColor="#302516" />
          <Stop offset="1" stopColor="#100E0A" />
        </LinearGradient>
        <LinearGradient id="homeFloor" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#292115" />
          <Stop offset="1" stopColor="#151109" />
        </LinearGradient>
        <LinearGradient id="homeWarmAmbient" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#CFA65A" stopOpacity={0.18} />
          <Stop offset="0.42" stopColor="#CFA65A" stopOpacity={0.06} />
          <Stop offset="0.72" stopColor="#D2A54E" stopOpacity={0.2} />
          <Stop offset="1" stopColor="#CFA65A" stopOpacity={0.12} />
        </LinearGradient>
        <LinearGradient id="homeGoldRibbon" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F4D78E" stopOpacity={0.05} />
          <Stop offset="0.55" stopColor="#D0A44F" stopOpacity={0.26} />
          <Stop offset="1" stopColor="#6C4A1D" stopOpacity={0.08} />
        </LinearGradient>
        <LinearGradient id="homeHorizonGlow" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E7BE69" stopOpacity={0} />
          <Stop offset="0.5" stopColor="#E7BE69" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#E7BE69" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="homeReflection" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F1D58E" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#A47731" stopOpacity={0} />
        </LinearGradient>
      </Defs>

      <Rect width={390} height={844} fill="url(#homeCharcoal)" />
      <Rect width={390} height={844} fill="url(#homeWarmAmbient)" />
      <Path
        d="M0 0 H71 C53 22 37 45 0 77 Z"
        fill="url(#homeGoldRibbon)"
      />
      <Path
        d="M0 13 C16 31 25 38 47 51 M0 26 C13 39 19 43 33 51"
        fill="none"
        stroke="#C99A4D"
        strokeWidth={1}
        opacity={0.32}
      />
      <Path
        d="M390 376 C359 389 348 425 390 461 L390 489 C340 452 340 402 390 367"
        fill="url(#homeGoldRibbon)"
      />
      <Path
        d="M0 586 Q74 550 146 580 Q194 600 245 574 Q316 541 390 579"
        fill="none"
        stroke="#C99A4D"
        strokeWidth={2}
        opacity={0.5}
      />
      <Path
        d="M0 599 Q77 562 146 591 Q194 610 247 586 Q317 553 390 591"
        fill="none"
        stroke="#F0CF80"
        strokeWidth={1}
        opacity={0.24}
      />
      <Path
        d="M0 567 L0 531 L13 543 L24 513 L37 536 L51 504 L68 543 L81 528 L98 550 L113 538 L128 569 Z M390 567 L390 526 L376 539 L364 505 L350 537 L337 517 L321 551 L303 535 L289 563 Z"
        fill="#121413"
        opacity={0.94}
      />
      <Ellipse
        cx={196}
        cy={579}
        rx={150}
        ry={24}
        fill="url(#homeHorizonGlow)"
      />
      <Path
        d="M0 589 L0 571 L7 571 L13 557 L19 572 L25 566 L31 577 L38 550 L45 575 L52 564 L59 579 L66 557 L74 581 L83 568 L90 584 L98 562 L107 585 L116 570 L123 588 Z M390 589 L390 565 L383 571 L376 552 L369 575 L362 561 L355 581 L347 555 L339 578 L331 567 L322 586 L314 563 L305 584 L295 570 L286 590 Z"
        fill="#0B0D0D"
      />
      <Path
        d="M0 583 C42 568 72 580 107 589 C137 596 166 601 194 590 C222 579 244 574 267 583"
        fill="none"
        stroke="#765724"
        strokeWidth={8}
        opacity={0.2}
      />
      <Path
        d="M0 579 C42 564 72 576 107 585 C137 592 166 597 194 586 C222 575 244 570 267 579"
        fill="none"
        stroke="#E0B963"
        strokeWidth={2}
        opacity={0.64}
      />
      <Path
        d="M240 591 C280 586 313 572 337 549 C359 528 371 498 390 472 L390 508 C372 532 360 556 337 573 C309 594 276 601 240 599 Z"
        fill="url(#homeGoldRibbon)"
      />
      <Path
        d="M244 588 C282 583 315 568 339 545 C361 523 373 493 390 472"
        fill="none"
        stroke="#F0CF80"
        strokeWidth={2}
        opacity={0.76}
      />
      <Path
        d="M249 593 C287 589 317 577 342 554"
        fill="none"
        stroke="#8E692C"
        strokeWidth={5}
        opacity={0.24}
      />
      <Path
        d="M0 592 Q195 556 390 592 V844 H0 Z"
        fill="url(#homeFloor)"
        opacity={0.9}
      />
      <Path
        d="M0 623 Q195 596 390 623 M0 656 Q195 635 390 656 M0 696 Q195 681 390 696 M0 744 Q195 735 390 744 M0 799 Q195 797 390 799 M0 843 H390"
        fill="none"
        stroke="#B38A46"
        strokeWidth={1}
        opacity={0.27}
      />
      <Path
        d="M195 592 L0 844 M195 592 L55 844 M195 592 L120 844 M195 592 V844 M195 592 L270 844 M195 592 L335 844 M195 592 L390 844"
        fill="none"
        stroke="#B38A46"
        strokeWidth={1}
        opacity={0.24}
      />
      <Polygon
        points="0,793 65,793 78,819 0,819"
        fill="#D5B56E"
        opacity={0.12}
      />
      <Polygon
        points="130,793 195,793 195,819 143,819"
        fill="#D5B56E"
        opacity={0.1}
      />
      <Polygon
        points="260,793 325,793 312,819 247,819"
        fill="#D5B56E"
        opacity={0.12}
      />
      <Polygon
        points="65,819 130,819 143,844 52,844"
        fill="#D5B56E"
        opacity={0.1}
      />
      <Polygon
        points="195,819 260,819 247,844 143,844"
        fill="#D5B56E"
        opacity={0.13}
      />
      <Polygon
        points="325,819 390,819 390,844 312,844"
        fill="#D5B56E"
        opacity={0.1}
      />
      <Ellipse
        cx={196}
        cy={615}
        rx={132}
        ry={16}
        fill="#D5AE5E"
        opacity={0.12}
      />
      <Path
        d="M37 629 Q194 610 353 629 M75 646 Q195 631 315 646 M112 664 Q195 653 278 664"
        fill="none"
        stroke="url(#homeReflection)"
        strokeWidth={2}
        opacity={0.52}
      />
      <Path
        d="M58 677 Q91 671 121 675 M260 682 Q293 675 326 680 M139 698 Q167 694 188 697"
        fill="none"
        stroke="#E1BD70"
        strokeWidth={1}
        opacity={0.2}
      />
      <Polygon points="77,744 111,744 133,799 80,799" fill="#D5B56E" opacity={0.07} />
      <Polygon points="150,744 195,744 195,799 133,799" fill="#D5B56E" opacity={0.06} />
      <Polygon points="240,744 279,744 310,799 257,799" fill="#D5B56E" opacity={0.07} />
      <Polygon points="35,799 80,799 55,844 0,844" fill="#D5B56E" opacity={0.08} />
      <Polygon points="133,799 195,799 195,844 120,844" fill="#D5B56E" opacity={0.06} />
      <Polygon points="257,799 310,799 335,844 270,844" fill="#D5B56E" opacity={0.08} />
    </Svg>
  );
}
