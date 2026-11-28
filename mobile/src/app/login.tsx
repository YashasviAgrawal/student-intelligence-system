import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { Redirect, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, Eye, EyeOff, GraduationCap, Sparkles, Users } from "lucide-react-native";
import { font, shadow, useTheme } from "@/theme";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { Ring } from "@/charts";
import { Button, Field, Input, Row } from "@/ui/core";
import { Aurora, GlassTile } from "@/ui/surfaces";
import { LogoMark } from "@/ui/Logo";
import { T } from "@/ui/Text";

const DEMO = process.env.EXPO_PUBLIC_DEMO === "true" || __DEV__;

export default function Login() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) return <Redirect href="/" />;

  async function submit(e = email, p = password) {
    setError(null);
    setBusy(true);
    try {
      await signIn(e.trim(), p);
      haptic.success();
      router.replace("/");
    } catch (err) {
      haptic.warning();
      setError(err instanceof Error ? err.message : "Couldn't sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <Aurora rounded={0} style={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 56, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
          <Row gap={10}>
            <LogoMark size={34} />
            <T variant="headline" tone="onInk" style={{ fontSize: 18 }}>
              {APP_NAME}
            </T>
          </Row>
          <T variant="displayLg" tone="onInk" style={{ marginTop: 28 }}>
            Know where you stand,{" "}
            <T variant="displayLg" tone="inkMuted" italic>
              and why.
            </T>
          </T>
          <T variant="callout" tone="inkMuted" style={{ marginTop: 10, lineHeight: 21 }}>
            Personalised diagnostics, weekly targets and a mentor in your pocket, all for your Class 10 boards.
          </T>
          <GlassTile style={{ marginTop: 24, flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Ring value={86} target={90} size={64} stroke={7} color="#ffffff" track="rgba(255,255,255,0.15)">
              <T variant="callout" tone="onInk" weight="semibold" tabular>
                86%
              </T>
            </Ring>
            <View style={{ flex: 1 }}>
              <T variant="micro" tone="inkMuted" style={{ fontSize: 9.5 }}>
                Board forecast
              </T>
              <T variant="headline" tone="onInk">
                On track · 4 pts to target
              </T>
              <Row gap={6} style={{ marginTop: 4 }}>
                <Sparkles size={12} color={c.inkMuted} />
                <T variant="caption" tone="inkMuted" style={{ fontSize: 11.5 }}>
                  Fix first: Light & Optics · 7 marks
                </T>
              </Row>
            </View>
          </GlassTile>
        </Aurora>

        <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: insets.bottom + 24, gap: 16 }}>
          <View>
            <T variant="title">Sign in</T>
            <T variant="callout" tone="muted" style={{ marginTop: 4 }}>
              Students and mentors use the same app.
            </T>
          </View>
          <Field label="Email">
            <Input value={email} onChangeText={setEmail} placeholder="you@school.edu" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" returnKeyType="next" />
          </Field>
          <Field label="Password">
            <View>
              <Input value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry={!show} autoComplete="password" textContentType="password" returnKeyType="go" onSubmitEditing={() => submit()} style={{ paddingRight: 48 }} />
              <Pressable accessibilityLabel={show ? "Hide password" : "Show password"} onPress={() => setShow((s) => !s)} style={{ position: "absolute", right: 6, top: 7, width: 36, height: 36, alignItems: "center", justifyContent: "center" }}>
                {show ? <EyeOff size={18} color={c.mutedText} /> : <Eye size={18} color={c.mutedText} />}
              </Pressable>
            </View>
          </Field>
          {error ? (
            <View style={{ backgroundColor: c.weakSoft, borderRadius: 14, padding: 12 }}>
              <T variant="callout" tone="weak">
                {error}
              </T>
            </View>
          ) : null}
          <Button title="Sign in" iconRight={ArrowRight} size="xl" block loading={busy} disabled={!email || !password} onPress={() => submit()} />

          {DEMO ? (
            <View style={{ marginTop: 8, gap: 10 }}>
              <Row gap={10}>
                <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
                <T variant="caption" tone="muted">
                  Explore with a demo account
                </T>
                <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
              </Row>
              <Row gap={10}>
                {[
                  { label: "Student", sub: "Aarav", email: "student@demo.school", Icon: GraduationCap },
                  { label: "Mentor", sub: "Ritika", email: "mentor@demo.school", Icon: Users },
                ].map((d) => (
                  <Pressable
                    key={d.label}
                    disabled={busy}
                    onPress={() => {
                      setEmail(d.email);
                      setPassword("demo1234");
                      void submit(d.email, "demo1234");
                    }}
                    style={({ pressed }) => [
                      { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 12, ...shadow(c, "xs") },
                      pressed && { transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" }}>
                      <d.Icon size={17} color={c.onPrimarySoft} />
                    </View>
                    <View>
                      <T style={{ fontFamily: font.semibold, fontSize: 14, color: c.text }}>{d.label}</T>
                      <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
                        {d.sub}
                      </T>
                    </View>
                  </Pressable>
                ))}
              </Row>
            </View>
          ) : null}
          <T variant="caption" tone="faint" style={{ textAlign: "center", marginTop: "auto", paddingTop: 16 }}>
            Trouble signing in? Ask your school admin to reset your password.
          </T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
