import * as ExpoHaptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type GameResultFeedback = 'win' | 'loss' | 'draw';
const VIBRATION_ENABLED_KEY = '@tictactoe/vibration-enabled';

let vibrationEnabled: boolean | null = null;
let preferenceRevision = 0;
let preferenceLoad: Promise<void> | null = null;

export function setHapticsEnabled(enabled: boolean): void {
  preferenceRevision += 1;
  vibrationEnabled = enabled;
  void AsyncStorage.setItem(VIBRATION_ENABLED_KEY, String(enabled)).catch(() => {});
}

async function loadVibrationPreference(): Promise<boolean> {
  if (vibrationEnabled !== null) return vibrationEnabled;

  if (!preferenceLoad) {
    const revisionAtRead = preferenceRevision;
    preferenceLoad = AsyncStorage.getItem(VIBRATION_ENABLED_KEY)
      .then((storedValue) => {
        if (preferenceRevision === revisionAtRead && vibrationEnabled === null) {
          vibrationEnabled = storedValue === null ? true : storedValue === 'true';
        }
      })
      .catch(() => {
        if (preferenceRevision === revisionAtRead && vibrationEnabled === null) {
          vibrationEnabled = true;
        }
      })
      .finally(() => {
        preferenceLoad = null;
      });
  }

  await preferenceLoad;
  return vibrationEnabled ?? true;
}

async function safelyRunHaptic(action: () => Promise<void>): Promise<void> {
  try {
    if (!(await loadVibrationPreference())) return;
    await action();
  } catch {
    // Haptics are optional device feedback and must never interrupt gameplay.
  }
}

export const haptics = {
  buttonTap: () =>
    safelyRunHaptic(() =>
      ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Light)
    ),
  validMove: () =>
    safelyRunHaptic(() =>
      ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Medium)
    ),
  invalidMove: () =>
    safelyRunHaptic(() =>
      ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Light)
    ),
  gameResult: (result: GameResultFeedback) => {
    const feedbackType = {
      win: ExpoHaptics.NotificationFeedbackType.Success,
      loss: ExpoHaptics.NotificationFeedbackType.Error,
      draw: ExpoHaptics.NotificationFeedbackType.Warning,
    }[result];
    return safelyRunHaptic(() => ExpoHaptics.notificationAsync(feedbackType));
  },
};
