import { Platform, Pressable, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "expo-router/tabs";
import type { LucideIcon } from "lucide-react-native";
import { font, useTheme } from "@/theme";
import { haptic } from "@/lib/haptics";
import { T } from "./Text";

/** Frosted bottom tab bar with a soft pill behind the active icon. */
export function TabBar({ state, descriptors, emitter, navigateToTab, icons, badges = {} }: BottomTabBarProps & { icons: Record<string, LucideIcon>; badges?: Record<string, number> }) {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const inner = (
    <View style={{ flexDirection: "row", height: 62, paddingHorizontal: 6 }}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = (options.title ?? route.name) as string;
        const Icon = icons[route.name];
        const badge = badges[route.name];
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={badge ? `${label}, ${badge} new` : label}
            onPress={() => {
              const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) {
                haptic.tap();
                navigateToTab(route.key);
              }
            }}
            style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 4 }}
          >
            <View style={{ width: 52, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: focused ? c.primarySoft : "transparent" }}>
              {Icon ? <Icon size={20} color={focused ? c.onPrimarySoft : c.faintText} strokeWidth={focused ? 2.4 : 2} /> : null}
              {badge ? (
                <View style={{ position: "absolute", top: 1, right: 9, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: c.weak, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.card }}>
                  <T style={{ color: "#fff", fontSize: 9.5, fontFamily: font.semibold }}>{badge > 9 ? "9+" : badge}</T>
                </View>
              ) : null}
            </View>
            <T style={{ fontSize: 11, fontFamily: font.medium, color: focused ? c.text : c.faintText }}>{label}</T>
          </Pressable>
        );
      })}
    </View>
  );
  const frame = {
    position: "absolute" as const,
    left: 0,
    right: 0,
    bottom: 0,
    paddingBottom: Math.max(insets.bottom, 8),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border,
  };
  if (Platform.OS === "ios") {
    return (
      <BlurView intensity={80} tint={isDark ? "dark" : "light"} style={frame}>
        {inner}
      </BlurView>
    );
  }
  // No cheap blur on Android/web: stay opaque so busy content never ghosts through.
  return <View style={[frame, { backgroundColor: c.card }]}>{inner}</View>;
}
