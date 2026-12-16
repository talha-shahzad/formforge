import { Platform } from 'react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getSetting, setSetting } from './db';

/**
 * The gym reminder: a notification at a set time on the days chosen. It is scheduled on the phone
 * itself, so it needs no account and no connection, and it keeps firing while the app is closed.
 */
export type Reminder = {
  enabled: boolean;
  /** 0 to 23. */
  hour: number;
  /** 0 to 59. */
  minute: number;
  /** Days it fires: 1 is Sunday, 7 is Saturday. All seven means every day. */
  days: number[];
};

export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
export const DEFAULT_REMINDER: Reminder = { enabled: false, hour: 18, minute: 0, days: EVERY_DAY };

/** Monday first, as a training week is usually read. */
export const WEEK: { day: number; short: string }[] = [
  { day: 2, short: 'Mon' },
  { day: 3, short: 'Tue' },
  { day: 4, short: 'Wed' },
  { day: 5, short: 'Thu' },
  { day: 6, short: 'Fri' },
  { day: 7, short: 'Sat' },
  { day: 1, short: 'Sun' },
];

const KEY = 'reminder';
const CHANNEL = 'gym-reminder';
/** Marks this app's reminder among scheduled notifications, so only those are replaced. */
const KIND = 'gym-reminder';

type Lib = typeof import('expo-notifications');
let lib: Lib | null = null;
let handling = false;
/** What a tap on the reminder does. Set when the app opens. */
let opener: (() => void) | null = null;
let listening = false;

/** Starts listening for taps on the reminder. Safe to call again: it listens once. */
function listen(N: Lib) {
  if (listening) return;
  listening = true;
  N.addNotificationResponseReceivedListener((response) => {
    if (response.notification.request.content.data?.kind === KIND) opener?.();
  });
}

/**
 * The notifications library is loaded the first time a reminder is needed and not before, so
 * people who never set one pay nothing for it at start-up.
 */
export function notifications(): Lib {
  lib ??= require('expo-notifications') as Lib;
  if (!handling) {
    handling = true;
    // Show the reminder even when it fires with the app open.
    lib.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
  }
  return lib;
}

export async function loadReminder(db: SQLiteDatabase): Promise<Reminder> {
  try {
    const raw = await getSetting(db, KEY);
    if (!raw) return DEFAULT_REMINDER;
    const r = JSON.parse(raw) as Partial<Reminder>;
    const days = Array.isArray(r.days) ? r.days.filter((d) => EVERY_DAY.includes(d)) : EVERY_DAY;
    return {
      enabled: !!r.enabled,
      hour: Number.isInteger(r.hour) ? Math.min(23, Math.max(0, r.hour!)) : DEFAULT_REMINDER.hour,
      minute: Number.isInteger(r.minute) ? Math.min(59, Math.max(0, r.minute!)) : DEFAULT_REMINDER.minute,
      days: days.length ? days : EVERY_DAY,
    };
  } catch {
    return DEFAULT_REMINDER; // a setting that cannot be read is treated as never set
  }
}

/**
 * 'scheduled': it will fire. 'off': nothing is scheduled. 'denied': the phone does not allow this
 * app to notify. 'failed': scheduling threw, for a reason other than permission.
 */
export type Applied = 'scheduled' | 'off' | 'denied' | 'failed';

async function apply(r: Reminder): Promise<Applied> {
  const N = notifications();
  // Replace whatever was scheduled before, so a changed time never leaves the old one firing.
  const scheduled = await N.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((n) => n.content.data?.kind === KIND).map((n) => N.cancelScheduledNotificationAsync(n.identifier)));
  if (!r.enabled || r.days.length === 0) return 'off';

  // Android asks for permission only once the app has a channel, so the channel comes first.
  // Inside Expo Go a named channel cannot be created (the call is rejected there), so the reminder
  // then goes out on the default channel instead of failing.
  let channel: { channelId?: string } = {};
  if (Platform.OS === 'android') {
    try {
      await N.setNotificationChannelAsync(CHANNEL, { name: 'Gym reminder', importance: N.AndroidImportance.DEFAULT });
      channel = { channelId: CHANNEL };
    } catch {
      channel = {};
    }
  }
  let permission = await N.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await N.requestPermissionsAsync();
  if (!permission.granted) return 'denied';

  const content = { title: 'Time to train', body: 'Your gym reminder. Open FormForge to see which muscles are ready today.', data: { kind: KIND } };
  if (r.days.length === 7) {
    await N.scheduleNotificationAsync({ content, trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, ...channel } });
  } else {
    for (const weekday of r.days) {
      await N.scheduleNotificationAsync({ content, trigger: { type: N.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: r.hour, minute: r.minute, ...channel } });
    }
  }
  listen(N);
  return 'scheduled';
}

/**
 * Stores the reminder and schedules it. When the phone refuses notifications, or scheduling fails,
 * the reminder is stored as off, so the app never claims a reminder that cannot fire.
 */
export async function saveReminder(db: SQLiteDatabase, reminder: Reminder): Promise<Applied> {
  let applied: Applied;
  try {
    applied = await apply(reminder);
  } catch (e) {
    console.warn('[reminder] could not schedule:', e);
    applied = 'failed';
  }
  await setSetting(db, KEY, JSON.stringify({ ...reminder, enabled: applied === 'scheduled' }));
  return applied;
}

/**
 * Run once when the app opens. If a reminder is on, schedules it again (a restored or updated
 * install can lose its schedule) and sends a tap on the notification to the Workout tab.
 * Does nothing, and loads nothing, when no reminder is set.
 */
export async function bootReminders(db: SQLiteDatabase, onOpen: () => void): Promise<void> {
  opener = onOpen;
  try {
    const reminder = await loadReminder(db);
    if (!reminder.enabled) return;
    const N = notifications();
    listen(N);
    // If a tap on the reminder is what opened the app, act on it once and forget it.
    const last = await N.getLastNotificationResponseAsync();
    if (last?.notification.request.content.data?.kind === KIND) {
      await N.clearLastNotificationResponseAsync();
      onOpen();
    }
    const applied = await apply(reminder);
    if (applied !== 'scheduled') await setSetting(db, KEY, JSON.stringify({ ...reminder, enabled: false }));
  } catch {
    // A reminder that cannot be re-armed must not stop the app from opening.
  }
}

/** "6:00 PM" or "18:00", as this phone writes times. */
export function reminderTime(r: Pick<Reminder, 'hour' | 'minute'>): string {
  const d = new Date();
  d.setHours(r.hour, r.minute, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** "Every day at 6:00 PM", "Mon, Wed and Fri at 6:00 PM", or "Off". */
export function reminderSummary(r: Reminder): string {
  if (!r.enabled) return 'Off';
  const at = `at ${reminderTime(r)}`;
  if (r.days.length === 7) return `Every day ${at}`;
  const names = WEEK.filter((w) => r.days.includes(w.day)).map((w) => w.short);
  const list = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${list} ${at}`;
}
