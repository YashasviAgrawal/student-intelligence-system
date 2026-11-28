import { Text as RNText, type TextProps, type TextStyle } from "react-native";
import { font, useTheme } from "@/theme";

type Variant = "display" | "displayLg" | "title" | "headline" | "body" | "callout" | "caption" | "micro" | "stat" | "statLg";
type Tone = "default" | "muted" | "faint" | "primary" | "onPrimary" | "onInk" | "inkMuted" | "strong" | "average" | "weak" | "info";
type Weight = "regular" | "medium" | "semibold" | "bold";

const VARIANTS: Record<Variant, TextStyle & { weight: Weight | "display" }> = {
  displayLg: { fontSize: 40, lineHeight: 44, weight: "display", letterSpacing: -0.4 },
  display: { fontSize: 32, lineHeight: 36, weight: "display", letterSpacing: -0.3 },
  title: { fontSize: 21, lineHeight: 26, weight: "semibold", letterSpacing: -0.4 },
  headline: { fontSize: 16, lineHeight: 21, weight: "semibold", letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, weight: "regular" },
  callout: { fontSize: 14, lineHeight: 20, weight: "regular" },
  caption: { fontSize: 12.5, lineHeight: 17, weight: "regular" },
  micro: { fontSize: 11, lineHeight: 14, weight: "medium", letterSpacing: 0.8, textTransform: "uppercase" },
  stat: { fontSize: 24, lineHeight: 28, weight: "semibold", letterSpacing: -0.8, fontVariant: ["tabular-nums"] },
  statLg: { fontSize: 44, lineHeight: 48, weight: "semibold", letterSpacing: -1.6, fontVariant: ["tabular-nums"] },
};

export function T({
  variant = "body",
  tone = "default",
  weight,
  italic,
  tabular,
  style,
  ...props
}: TextProps & { variant?: Variant; tone?: Tone; weight?: Weight; italic?: boolean; tabular?: boolean }) {
  const { c } = useTheme();
  const { weight: vw, ...v } = VARIANTS[variant];
  const color: Record<Tone, string> = {
    default: c.text,
    muted: c.mutedText,
    faint: c.faintText,
    primary: c.primary,
    onPrimary: c.onPrimary,
    onInk: c.onInk,
    inkMuted: c.inkMuted,
    strong: c.strongInk,
    average: c.averageInk,
    weak: c.weakInk,
    info: c.infoInk,
  };
  const family = vw === "display" ? (italic ? font.displayItalic : font.display) : font[weight ?? vw];
  return (
    <RNText
      {...props}
      style={[v, { color: color[tone], fontFamily: family }, tabular && { fontVariant: ["tabular-nums"] }, style]}
    />
  );
}
