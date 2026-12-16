import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getSetting, setSetting } from './db';
import type { Goal } from './profile';
import { notifications } from './reminders';

/**
 * The rest between sets. One timer for the whole app, held in memory: it starts when a set is
 * logged, keeps running while you look at other screens, and is gone if the app is closed.
 */
export type Rest = {
  /** When the rest ends, in Date.now() milliseconds. */
  endsAt: number;
  /** Its full length in seconds, for the progress bar. */
  total: number;
  /** The exercise the next set belongs to. */
  label: string;
  /** A big lift (several joints) or a small one: each remembers its own length. */
  kind: RestKind;
};
export type RestKind = 'compound' | 'isolation';

/** Seconds of rest by goal, for big lifts and small ones. Matches what the setup screen promises. */
const DEFAULTS: Record<Goal, Record<RestKind, number>> = {
  strength: { compound: 180, isolation: 120 },
  muscle: { compound: 120, isolation: 75 },
  fitness: { compound: 75, isolation: 60 },
  weight: { compound: 75, isolation: 60 },
};
export const MIN_REST = 15;
export const MAX_REST = 600;

let rest: Rest | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** The rest in progress or just finished, or null. Finished rests stay until dismissed or replaced. */
export function useRest(): Rest | null {
  return useSyncExternalStore(subscribe, () => rest);
}

const settingKey = (kind: RestKind) => `rest.${kind}`;

/** How long to rest: what this person last chose for this kind of lift, else what suits their goal. */
export async function restLength(db: SQLiteDatabase, goal: Goal, kind: RestKind): Promise<number> {
  const stored = Number(await getSetting(db, settingKey(kind)));
  return stored >= MIN_REST && stored <= MAX_REST ? stored : DEFAULTS[goal][kind];
}

/* ---------- telling you when the phone is locked ---------- */

const CHANNEL = 'rest-timer';
const KIND = 'rest-timer';
let scheduledId: string | null = null;

async function cancelAlert() {
  const id = scheduledId;
  scheduledId = null;
  if (!id) return;
  try {
    await notifications().cancelScheduledNotificationAsync(id);
  } catch {
    // Already fired or already gone.
  }
}

/** Whether this phone lets the app notify. `ask` puts the question to the person if it still can be. */
export async function canAlert(ask = false): Promise<boolean> {
  try {
    const N = notifications();
    let permission = await N.getPermissionsAsync();
    if (!permission.granted && ask && permission.canAskAgain) {
      // Android asks for permission only once the app has a channel.
      if (Platform.OS === 'android') await N.setNotificationChannelAsync(CHANNEL, { name: 'Rest timer', importance: N.AndroidImportance.HIGH }).catch(() => {});
      permission = await N.requestPermissionsAsync();
    }
    return permission.granted;
  } catch {
    return false;
  }
}

/** Schedules the "rest over" notification, if the phone already allows notifications. Never asks. */
async function scheduleAlert(r: Rest) {
  await cancelAlert();
  const seconds = Math.round((r.endsAt - Date.now()) / 1000);
  if (seconds < 1 || !(await canAlert())) return;
  try {
    const N = notifications();
    let channel: { channelId?: string } = {};
    if (Platform.OS === 'android') {
      try {
        await N.setNotificationChannelAsync(CHANNEL, { name: 'Rest timer', importance: N.AndroidImportance.HIGH });
        channel = { channelId: CHANNEL };
      } catch {
        channel = {}; // inside Expo Go a named channel cannot be created
      }
    }
    const id = await N.scheduleNotificationAsync({
      content: { title: 'Rest over', body: `Next set: ${r.label}`, data: { kind: KIND } },
      trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, ...channel },
    });
    // A newer rest may have started while this one was being scheduled.
    if (rest === r) scheduledId = id;
    else N.cancelScheduledNotificationAsync(id).catch(() => {});
  } catch {
    // The timer on screen still works without the notification.
  }
}

/** Schedules the notification for the rest in progress: called once the phone has just been allowed to notify. */
export function refreshAlert() {
  if (rest) scheduleAlert(rest);
}

/* ---------- starting, changing, ending ---------- */

export function startRest(seconds: number, label: string, kind: RestKind) {
  rest = { endsAt: Date.now() + seconds * 1000, total: seconds, label, kind };
  emit();
  scheduleAlert(rest);
}

/** Makes the running rest longer or shorter, and remembers the new length for this kind of lift. */
export function adjustRest(db: SQLiteDatabase, deltaSeconds: number) {
  if (!rest) return;
  const total = Math.min(MAX_REST, Math.max(MIN_REST, rest.total + deltaSeconds));
  const change = total - rest.total;
  if (!change) return;
  rest = { ...rest, total, endsAt: rest.endsAt + change * 1000 };
  emit();
  setSetting(db, settingKey(rest.kind), String(total)).catch(() => {});
  scheduleAlert(rest);
}

/** Ends the rest: skipped, dismissed after it ran out, or replaced by leaving the workout. */
export function stopRest() {
  if (!rest) return;
  rest = null;
  emit();
  cancelAlert();
}

/** Seconds left, never below zero. */
export const restLeft = (r: Rest, now = Date.now()) => Math.max(0, Math.ceil((r.endsAt - now) / 1000));

/** 95 -> "1:35". */
export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
