/* Design tokens: the React Native twin of the web design system.
   Semantic roles only; components never use raw colours.
   Status colours (strong / average / weak) are reserved for performance state
   and always ship with a label or icon. Subject colours are the validated
   categorical order (identity only). */

export type Palette = {
  canvas: string;
  card: string;
  cardRaised: string;
  text: string;
  muted: string;
  mutedText: string;
  faintText: string;
  border: string;
  borderStrong: string;
  input: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primarySoft: string;
  onPrimarySoft: string;
  ink: string;
  onInk: string;
  inkMuted: string;
  strong: string;
  strongInk: string;
  strongSoft: string;
  average: string;
  averageInk: string;
  averageSoft: string;
  weak: string;
  weakInk: string;
  weakSoft: string;
  info: string;
  infoInk: string;
  infoSoft: string;
  subjects: [string, string, string, string, string];
  chartGrid: string;
  chartAxis: string;
  shadow: string;
  overlay: string;
};

export const light: Palette = {
  canvas: "#f7f7fa",
  card: "#ffffff",
  cardRaised: "#ffffff",
  text: "#17161f",
  muted: "#f0f0f5",
  mutedText: "#6a6977",
  faintText: "#9998a6",
  border: "#e6e6ee",
  borderStrong: "#d4d4de",
  input: "#dcdce5",
  primary: "#4f46e5",
  primaryPressed: "#4338ca",
  onPrimary: "#ffffff",
  primarySoft: "#eeedfd",
  onPrimarySoft: "#3f37c9",
  ink: "#1b1838",
  onInk: "#f7f7fb",
  inkMuted: "#b3b0cf",
  strong: "#0aac23",
  strongInk: "#0b7a1e",
  strongSoft: "#e6f7e9",
  average: "#fbb315",
  averageInk: "#8a5a00",
  averageSoft: "#fdf4de",
  weak: "#dc3c3d",
  weakInk: "#b42324",
  weakSoft: "#fcebeb",
  info: "#257de0",
  infoInk: "#1b5fb0",
  infoSoft: "#e8f1fc",
  subjects: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"],
  chartGrid: "#ececf0",
  chartAxis: "#c2c2c8",
  shadow: "#1c1a33",
  overlay: "rgba(20,18,40,0.45)",
};

export const dark: Palette = {
  canvas: "#111116",
  card: "#18181f",
  cardRaised: "#1f1f27",
  text: "#f4f4f7",
  muted: "#22222b",
  mutedText: "#a8a7b6",
  faintText: "#77768a",
  border: "#2a2a34",
  borderStrong: "#363642",
  input: "#33333e",
  primary: "#7c74f4",
  primaryPressed: "#8d86f6",
  onPrimary: "#ffffff",
  primarySoft: "#26234a",
  onPrimarySoft: "#c9c5fb",
  ink: "#1d1a3d",
  onInk: "#f7f7fb",
  inkMuted: "#b9b6d6",
  strong: "#0aac23",
  strongInk: "#53c556",
  strongSoft: "#16301b",
  average: "#fbb315",
  averageInk: "#f5c04a",
  averageSoft: "#352a12",
  weak: "#dc3c3d",
  weakInk: "#f07a7a",
  weakSoft: "#3a1b1c",
  info: "#338ced",
  infoInk: "#7db6f5",
  infoSoft: "#15263b",
  subjects: ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"],
  chartGrid: "#2a2a31",
  chartAxis: "#4a4a52",
  shadow: "#000000",
  overlay: "rgba(0,0,0,0.6)",
};

export const radius = { xs: 6, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const font = {
  regular: "Geist_400Regular",
  medium: "Geist_500Medium",
  semibold: "Geist_600SemiBold",
  bold: "Geist_700Bold",
  display: "InstrumentSerif_400Regular",
  displayItalic: "InstrumentSerif_400Regular_Italic",
} as const;
