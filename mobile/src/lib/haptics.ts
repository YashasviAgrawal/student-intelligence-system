import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

/* Subtle haptics for key moments. No-ops on web. */
const enabled = Platform.OS === "ios" || Platform.OS === "android";

export const haptic = {
  tap: () => enabled && void Haptics.selectionAsync().catch(() => {}),
  light: () => enabled && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  success: () => enabled && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warning: () => enabled && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};
