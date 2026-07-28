/**
 * Daily local reminder — max one per day, user-scheduled, silenceable.
 *
 * Copy rules (docs/DESIGN.md §3): neutral wording, no guilt, no streak panic,
 * no loss-aversion. If the user missed a day the home screen says "welcome
 * back"; the notification itself never scolds.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { BRAND } from '../brand/brand';

const REMINDER_ID = 'sanad.daily-reminder';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureReminderPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (current.canAskAgain === false) return false;
  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}

/**
 * Schedule (or replace) a single daily local notification at `hour` local time.
 * Pass `null` to cancel.
 */
export async function setDailyReminder(hour: number | null, body?: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((n) => n.identifier === REMINDER_ID || n.content.data?.kind === 'daily-reminder')
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );

  if (hour === null) return;

  const granted = await ensureReminderPermission();
  if (!granted) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      bypassDnd: false,
    });
  }

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: BRAND.name,
      // Neutral. Never "your streak is about to die".
      body: body ?? 'A few quiet minutes with the Qur’an, when you are ready.',
      data: { kind: 'daily-reminder' },
      sound: false,
      ...(Platform.OS === 'android' ? { channelId: 'reminders' } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: Math.max(0, Math.min(23, Math.floor(hour))),
      minute: 0,
    },
  });
}

export async function clearDailyReminder(): Promise<void> {
  await setDailyReminder(null);
}
