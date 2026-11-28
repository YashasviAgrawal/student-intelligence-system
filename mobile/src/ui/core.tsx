import { useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ChevronLeft, Minus, Plus, type LucideIcon } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { font, radius, shadow, toneColors, useTheme } from "@/theme";
import { haptic } from "@/lib/haptics";
import { hashString, initials } from "@/lib/format";
import { T } from "./Text";

/* ── Layout ─────────────────────────────────────────────────────── */

/** Scrollable screen with safe areas, pull-to-refresh and room for the tab bar. */
export function Screen({
  children,
  onRefresh,
  refreshing = false,
  tabBar = true,
  header,
  contentStyle,
  scroll = true,
}: {
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  tabBar?: boolean;
  header?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: header ? 8 : insets.top + 12, paddingBottom: (tabBar ? 96 : 32) + insets.bottom, paddingHorizontal: 20, gap: 24 };
  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      {header}
      {scroll ? (
        <ScrollView
          contentContainerStyle={[pad, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.mutedText} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
      )}
    </View>
  );
}

/** Top bar for stack screens: back button, centred title, optional actions. */
export function StackHeader({ title, right, onBack, transparent }: { title?: string; right?: ReactNode; onBack?: () => void; transparent?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top,
        backgroundColor: transparent ? "transparent" : c.canvas,
        borderBottomWidth: transparent ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
      }}
    >
      <View style={{ height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 8, gap: 4 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))} />
        <T variant="headline" numberOfLines={1} style={{ flex: 1, textAlign: "center" }}>
          {title ?? ""}
        </T>
        <View style={{ minWidth: 40, alignItems: "flex-end", flexDirection: "row", justifyContent: "flex-end" }}>{right}</View>
      </View>
    </View>
  );
}

export function PageTitle({ eyebrow, title, subtitle, right }: { eyebrow?: string; title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}>
      <View style={{ flex: 1 }}>
        {eyebrow ? (
          <T variant="callout" tone="muted">
            {eyebrow}
          </T>
        ) : null}
        <T variant="display">{title}</T>
        {subtitle ? (
          <T variant="callout" tone="muted" style={{ marginTop: 6 }}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Section({ title, subtitle, action, children, style }: { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      {title ? (
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 12, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T variant="headline">{title}</T>
            {subtitle ? (
              <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                {subtitle}
              </T>
            ) : null}
          </View>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Card({ children, style, padded = true, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  const base: ViewStyle = { backgroundColor: c.card, borderRadius: radius.xxl, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, padding: padded ? 16 : 0, ...shadow(c, "card") };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { transform: [{ scale: 0.985 }], opacity: 0.96 }, style]}>
      {children}
    </Pressable>
  );
}

export function Row({ children, gap = 12, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }, style]} />;
}

/* ── Buttons ────────────────────────────────────────────────────── */

type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "light" | "ink" | "danger";

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  loading,
  disabled,
  block,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg" | "xl";
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const v: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.primary, fg: c.onPrimary },
    secondary: { bg: c.card, fg: c.text, border: c.border },
    soft: { bg: c.primarySoft, fg: c.onPrimarySoft },
    ghost: { bg: "transparent", fg: c.mutedText },
    light: { bg: "#ffffff", fg: "#1b1838" },
    ink: { bg: "rgba(255,255,255,0.12)", fg: c.onInk, border: "rgba(255,255,255,0.18)" },
    danger: { bg: c.weakSoft, fg: c.weakInk },
  };
  const h = { sm: 36, md: 44, lg: 50, xl: 56 }[size];
  const fs = { sm: 13.5, md: 15, lg: 15.5, xl: 16.5 }[size];
  const { bg, fg, border } = v[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      onPress={() => {
        haptic.light();
        onPress?.();
      }}
      style={({ pressed }) => [
        {
          height: h,
          paddingHorizontal: size === "sm" ? 14 : 20,
          borderRadius: size === "xl" ? 18 : size === "sm" ? 11 : 14,
          backgroundColor: bg,
          borderWidth: border ? StyleSheet.hairlineWidth * 2 : 0,
          borderColor: border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          alignSelf: block ? "stretch" : "flex-start",
          opacity: disabled ? 0.45 : 1,
        },
        variant === "primary" && { boxShadow: `0px 8px 20px -10px ${c.primary}` },
        variant === "secondary" && shadow(c, "xs"),
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon ? <Icon size={size === "sm" ? 16 : 18} color={fg} strokeWidth={2.2} /> : null}
          <T style={{ color: fg, fontSize: fs, fontFamily: font.semibold }}>{title}</T>
          {IconRight ? <IconRight size={18} color={fg} strokeWidth={2.2} /> : null}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon: Icon, label, onPress, tone = "default", badge }: { icon: LucideIcon; label: string; onPress?: () => void; tone?: "default" | "card" | "ink"; badge?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      style={({ pressed }) => [
        { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
        tone === "card" && { backgroundColor: c.card, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, ...shadow(c, "xs") },
        tone === "ink" && { backgroundColor: "rgba(255,255,255,0.12)" },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Icon size={20} color={tone === "ink" ? c.onInk : c.text} strokeWidth={2} />
      {badge ? <View style={{ position: "absolute", top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: c.weak, borderWidth: 1.5, borderColor: c.card }} /> : null}
    </Pressable>
  );
}

/* ── Badges, progress, avatar ───────────────────────────────────── */

export type Tone = "strong" | "average" | "weak" | "info" | "primary" | "neutral";

export function Badge({ label, tone = "neutral", icon: Icon, dot, size = "md", style }: { label: string; tone?: Tone | "ink"; icon?: LucideIcon; dot?: boolean; size?: "sm" | "md"; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const t = tone === "ink" ? { fg: c.onInk, bg: "rgba(255,255,255,0.12)", solid: "#fff" } : toneColors(c, tone);
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", backgroundColor: t.bg, borderRadius: 999, paddingHorizontal: size === "sm" ? 8 : 10, height: size === "sm" ? 22 : 26 }, style]}>
      {dot ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.solid }} /> : null}
      {Icon ? <Icon size={size === "sm" ? 12 : 13} color={t.fg} strokeWidth={2.2} /> : null}
      <T style={{ color: t.fg, fontSize: size === "sm" ? 11.5 : 12.5, fontFamily: font.medium }}>{label}</T>
    </View>
  );
}

export function ProgressBar({ value, max = 100, tone = "primary", marker, height = 6, onInk }: { value: number; max?: number; tone?: Tone; marker?: number; height?: number; onInk?: boolean }) {
  const { c } = useTheme();
  const t = toneColors(c, tone);
  const w = Math.max(0, Math.min(100, (value / Math.max(max, 0.0001)) * 100));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max, now: Math.round(value) }}
      style={{ height, borderRadius: height, backgroundColor: onInk ? "rgba(255,255,255,0.15)" : tone === "neutral" ? c.muted : t.bg, overflow: "visible", justifyContent: "center" }}
    >
      <View style={{ width: `${w}%`, height: "100%", borderRadius: height, backgroundColor: onInk ? "#fff" : t.solid }} />
      {marker != null ? (
        <View style={{ position: "absolute", left: `${Math.max(0, Math.min(100, (marker / max) * 100))}%`, width: 2, height: height + 6, marginLeft: -1, borderRadius: 1, backgroundColor: c.text }} />
      ) : null}
    </View>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const hue = hashString(name) % 360;
  return (
    <LinearGradient
      colors={[`hsl(${hue}, 55%, 62%)`, `hsl(${(hue + 40) % 360}, 58%, 44%)`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center" }}
    >
      <T style={{ color: "#fff", fontSize: Math.max(11, size * 0.36), fontFamily: font.semibold }}>{initials(name)}</T>
    </LinearGradient>
  );
}

/* ── Inputs ─────────────────────────────────────────────────────── */

export function Field({ label, hint, error, optional, children }: { label?: string; hint?: string; error?: string | null; optional?: boolean; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Row gap={6}>
          <T variant="callout" weight="medium">
            {label}
          </T>
          {optional ? (
            <T variant="caption" tone="faint">
              Optional
            </T>
          ) : null}
        </Row>
      ) : null}
      {children}
      {error ? (
        <T variant="caption" tone="weak">
          {error}
        </T>
      ) : hint ? (
        <T variant="caption" tone="muted">
          {hint}
        </T>
      ) : null}
    </View>
  );
}

export function Input({ style, multiline, ...props }: TextInputProps) {
  const { c } = useTheme();
  return (
    <TextInput
      placeholderTextColor={c.faintText}
      multiline={multiline}
      {...props}
      style={[
        {
          minHeight: multiline ? 96 : 50,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: c.input,
          backgroundColor: c.card,
          color: c.text,
          fontFamily: font.regular,
          fontSize: 16,
          paddingHorizontal: 14,
          paddingVertical: multiline ? 12 : 0,
          textAlignVertical: multiline ? "top" : "center",
        },
        style,
      ]}
    />
  );
}

export function Chips<V extends string>({
  options,
  value,
  onChange,
  multiple,
}: {
  options: { value: V; label: string }[];
  value: V | V[] | null;
  onChange: (v: V) => void;
  multiple?: boolean;
}) {
  const { c } = useTheme();
  const on = (v: V) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }} accessibilityRole={multiple ? undefined : "radiogroup"}>
      {options.map((o) => {
        const sel = on(o.value);
        return (
          <Pressable
            key={o.value}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityState={{ checked: sel }}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={({ pressed }) => [
              { height: 40, paddingHorizontal: 15, borderRadius: 999, borderWidth: 1, justifyContent: "center" },
              sel ? { backgroundColor: c.primary, borderColor: c.primary } : { backgroundColor: c.card, borderColor: c.border },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}
          >
            <T style={{ fontSize: 14, fontFamily: font.medium, color: sel ? c.onPrimary : c.text }}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Segmented<V extends string>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: c.muted, borderRadius: 14, padding: 4, gap: 4 }} accessibilityRole="tablist">
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: sel }}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={[{ flex: 1, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" }, sel && { backgroundColor: c.card, ...shadow(c, "xs") }]}
          >
            <T style={{ fontSize: 13.5, fontFamily: font.medium, color: sel ? c.text : c.mutedText }}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ value, onChange, min = 0, max = 100, step = 1, suffix, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; label: string }) {
  const { c } = useTheme();
  const set = (v: number) => {
    haptic.tap();
    onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  };
  const btn = (Icon: LucideIcon, dir: number, disabled: boolean, a11y: string) => (
    <Pressable accessibilityLabel={a11y} disabled={disabled} onPress={() => set(value + dir * step)} style={({ pressed }) => [{ width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" }, pressed && { backgroundColor: c.muted }, disabled && { opacity: 0.3 }]}>
      <Icon size={16} color={c.mutedText} />
    </Pressable>
  );
  return (
    <Row gap={2} style={{ backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.border, padding: 3 }}>
      {btn(Minus, -1, value <= min, `Decrease ${label}`)}
      <T variant="callout" weight="semibold" tabular style={{ minWidth: 52, textAlign: "center" }}>
        {value}
        {suffix ? <T variant="caption" tone="muted">{suffix}</T> : null}
      </T>
      {btn(Plus, 1, value >= max, `Increase ${label}`)}
    </Row>
  );
}

/* ── Feedback ───────────────────────────────────────────────────── */

export function EmptyState({ icon: Icon, title, body, action }: { icon?: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: "center", paddingVertical: 36, paddingHorizontal: 20, gap: 8 }}>
      {Icon ? (
        <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: c.card, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, alignItems: "center", justifyContent: "center", marginBottom: 6, ...shadow(c, "card") }}>
          <Icon size={24} color={c.mutedText} />
        </View>
      ) : null}
      <T variant="headline" style={{ textAlign: "center" }}>
        {title}
      </T>
      {body ? (
        <T variant="callout" tone="muted" style={{ textAlign: "center", maxWidth: 300 }}>
          {body}
        </T>
      ) : null}
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
    </View>
  );
}

export function Skeleton({ height = 20, width = "100%", radius: r = 12, style }: { height?: number; width?: number | `${number}%`; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const [o] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(o, { toValue: 0.55, duration: 700, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View style={[{ height, width, borderRadius: r, backgroundColor: c.muted, opacity: o }, style]} />;
}

export function ScreenSkeleton({ hero = true }: { hero?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.canvas, paddingTop: insets.top + 16, paddingHorizontal: 20, gap: 16 }}>
      <Skeleton height={14} width={110} />
      <Skeleton height={32} width={190} />
      {hero ? <Skeleton height={230} radius={28} /> : null}
      <Skeleton height={84} radius={22} />
      <Skeleton height={84} radius={22} />
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const msg = error instanceof Error ? error.message : "Something went wrong.";
  return <EmptyState title="Couldn't load this" body={msg} action={onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} /> : undefined} />;
}

export function PressRow({ children, onPress, style }: PressableProps & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12 }, pressed && { backgroundColor: c.muted }, style]}>
      {children}
    </Pressable>
  );
}
