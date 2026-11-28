import { createContext, useContext, type ReactNode } from "react";
import { useColorScheme, type ViewStyle } from "react-native";
import { dark, light, type Palette } from "./tokens";

export * from "./tokens";

type Theme = { c: Palette; isDark: boolean };

const ThemeCtx = createContext<Theme>({ c: light, isDark: false });

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  return <ThemeCtx.Provider value={{ c: isDark ? dark : light, isDark }}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  return useContext(ThemeCtx);
}

/** Two-layer soft shadow (cross-platform `boxShadow`, RN ≥ 0.76). */
export function shadow(c: Palette, level: "xs" | "card" | "pop" = "card"): ViewStyle {
  const a = c === dark ? 0.5 : 1;
  if (level === "xs") return { boxShadow: `0px 1px 2px rgba(28,26,51,${0.05 * a})` };
  if (level === "pop") return { boxShadow: `0px 2px 4px rgba(28,26,51,${0.05 * a}), 0px 16px 40px -8px rgba(28,26,51,${0.22 * a})` };
  return { boxShadow: `0px 1px 2px rgba(28,26,51,${0.04 * a}), 0px 10px 24px -12px rgba(28,26,51,${0.1 * a})` };
}

export function subjectColor(c: Palette, slot: number) {
  return c.subjects[Math.min(5, Math.max(1, slot)) - 1];
}

export function toneColors(c: Palette, tone: "strong" | "average" | "weak" | "info" | "primary" | "neutral") {
  switch (tone) {
    case "strong":
      return { fg: c.strongInk, bg: c.strongSoft, solid: c.strong };
    case "average":
      return { fg: c.averageInk, bg: c.averageSoft, solid: c.average };
    case "weak":
      return { fg: c.weakInk, bg: c.weakSoft, solid: c.weak };
    case "info":
      return { fg: c.infoInk, bg: c.infoSoft, solid: c.info };
    case "primary":
      return { fg: c.onPrimarySoft, bg: c.primarySoft, solid: c.primary };
    default:
      return { fg: c.mutedText, bg: c.muted, solid: c.faintText };
  }
}
