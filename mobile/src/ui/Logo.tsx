import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id="lg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#6d5df5" />
          <Stop offset="0.55" stopColor="#5048e5" />
          <Stop offset="1" stopColor="#3b2fc9" />
        </LinearGradient>
      </Defs>
      <Rect width="32" height="32" rx="9" fill="url(#lg)" />
      <Path d="M7 23.5c3.2 0 4.1-5.5 7.3-5.5s3.6 3 6.4 3c2.6 0 3.2-6.8 4.3-11" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx="25" cy="9.5" r="2.6" fill="#fff" />
    </Svg>
  );
}
