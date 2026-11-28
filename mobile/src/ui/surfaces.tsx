import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { BookOpen, CircleAlert, CircleCheck, FlaskConical, Globe2, Languages, Sigma, X, type LucideIcon } from "lucide-react-native";
import { radius, shadow, subjectColor, useTheme } from "@/theme";
import { haptic } from "@/lib/haptics";
import { T } from "./Text";

/* ── Aurora: ink base with a soft brand glow (hero surfaces) ────── */
export function Aurora({ children, style, rounded = radius.xxxl }: { children: ReactNode; style?: StyleProp<ViewStyle>; rounded?: number }) {
  const { c } = useTheme();
  return (
    <View style={[{ borderRadius: rounded, overflow: "hidden", backgroundColor: c.ink, ...shadow(c, "pop") }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="a1" cx="100" cy="0" r="85" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#8b5cf6" stopOpacity="0.62" />
            <Stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="a2" cx="0" cy="100" r="80" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#3b6ff5" stopOpacity="0.5" />
            <Stop offset="1" stopColor="#3b6ff5" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="a3" cx="72" cy="112" r="55" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#e0479e" stopOpacity="0.38" />
            <Stop offset="1" stopColor="#e0479e" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#a1)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#a2)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#a3)" />
      </Svg>
      {children}
    </View>
  );
}

export function GlassTile({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.14)", padding: 12 }, style]}>{children}</View>;
}

/* ── Subject icon ───────────────────────────────────────────────── */
const SUBJECT_ICONS: Record<string, LucideIcon> = { MATH: Sigma, SCI: FlaskConical, SST: Globe2, ENG: BookOpen, HIN: Languages };

export function SubjectIcon({ code, slot, size = 36 }: { code: string; slot: number; size?: number }) {
  const { c, isDark } = useTheme();
  const color = subjectColor(c, slot);
  const Icon = SUBJECT_ICONS[code] ?? BookOpen;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: `${color}${isDark ? "33" : "1f"}`,
        borderWidth: 1,
        borderColor: `${color}${isDark ? "55" : "38"}`,
      }}
    >
      <Icon size={size * 0.5} color={color} strokeWidth={2.1} />
    </View>
  );
}

export function SubjectDot({ slot, size = 8 }: { slot: number; size?: number }) {
  const { c } = useTheme();
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: subjectColor(c, slot) }} />;
}

/* ── Bottom sheet ───────────────────────────────────────────────── */
export function Sheet({ open, onClose, title, subtitle, children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [y] = useState(() => new Animated.Value(600));
  useEffect(() => {
    if (open) {
      y.setValue(600);
      Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 220, mass: 0.9 }).start();
    }
  }, [open, y]);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]} />
        <Animated.View
          style={{
            transform: [{ translateY: y }],
            backgroundColor: c.card,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            maxHeight: "90%",
            width: "100%",
            maxWidth: 520,
            alignSelf: "center",
            ...shadow(c, "pop"),
          }}
        >
          <View style={{ alignItems: "center", paddingTop: 10 }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.borderStrong }} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T variant="headline" style={{ fontSize: 18 }}>
                {title}
              </T>
              {subtitle ? (
                <T variant="caption" tone="muted" style={{ marginTop: 2 }}>
                  {subtitle}
                </T>
              ) : null}
            </View>
            <Pressable accessibilityLabel="Close" onPress={onClose} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.muted, alignItems: "center", justifyContent: "center" }}>
              <X size={16} color={c.mutedText} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: insets.bottom + 20, gap: 16 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ── Toasts ─────────────────────────────────────────────────────── */
type ToastMsg = { id: number; text: string; tone: "success" | "error" };
const ToastCtx = createContext<(text: string, tone?: ToastMsg["tone"]) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const [o] = useState(() => new Animated.Value(0));
  const show = useCallback(
    (text: string, tone: ToastMsg["tone"] = "success") => {
      if (tone === "success") haptic.success();
      else haptic.warning();
      setMsg({ id: Date.now(), text, tone });
      o.setValue(0);
      Animated.sequence([Animated.spring(o, { toValue: 1, useNativeDriver: true }), Animated.delay(2200), Animated.timing(o, { toValue: 0, duration: 220, useNativeDriver: true })]).start(() => setMsg(null));
    },
    [o],
  );
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: insets.top + 8,
            left: 20,
            right: 20,
            alignItems: "center",
            opacity: o,
            transform: [{ translateY: o.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.cardRaised, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, maxWidth: 440, ...shadow(c, "pop") }}>
            {msg.tone === "success" ? <CircleCheck size={18} color={c.strong} /> : <CircleAlert size={18} color={c.weak} />}
            <T variant="callout" weight="medium" style={{ flexShrink: 1 }}>
              {msg.text}
            </T>
          </View>
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
