import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { CARE_AREAS, type CareArea } from '@/data/gentle';
import { getSetting, setSetting } from './db';

/**
 * What the app knows about the person using it: five answers given once, on first run, and changed
 * from the Workout tab. Every answer changes something the app does; none is asked for its own sake.
 */
export type Experience = 'new' | 'some' | 'regular';
export type Goal = 'strength' | 'muscle' | 'fitness' | 'weight';
export type Place = 'gym' | 'home';

export type Profile = {
  experience: Experience;
  goal: Goal;
  place: Place;
  /** Parts of the body to go easy on. Empty when nothing needs care. */
  care: CareArea[];
  /** Simple mode: each exercise page opens folded, and the set logger leaves out the effort score. */
  simple: boolean;
};

export const EXPERIENCES: { id: Experience; label: string; effect: string }[] = [
  { id: 'new', label: 'New to it', effect: 'Each exercise opens with a short guide to finding your first weight. Programmes on the Workout tab plan eight weeks for you: Beginner at the gym, or Women at home.' },
  { id: 'some', label: 'Some months', effect: 'The first-weight guide is one tap away on an exercise you have not done.' },
  { id: 'regular', label: 'Years', effect: 'No guides. The first-weight guide stays one tap away if you want it.' },
];

export const GOALS: { id: Goal; label: string; effect: string }[] = [
  { id: 'strength', label: 'Get stronger', effect: 'Long rests: 3 minutes on big lifts, 2 on small ones.' },
  { id: 'muscle', label: 'Build muscle', effect: 'Medium rests: 2 minutes on big lifts, 75 seconds on small ones.' },
  { id: 'fitness', label: 'General fitness', effect: 'Short rests: 75 seconds on big lifts, 1 minute on small ones.' },
  { id: 'weight', label: 'Lose weight', effect: 'Short rests: 75 seconds on big lifts, 1 minute on small ones.' },
];

export const PLACES: { id: Place; label: string; effect: string }[] = [
  { id: 'gym', label: 'A gym', effect: 'Build a workout starts from gym machines.' },
  { id: 'home', label: 'At home', effect: 'Build a workout starts with no equipment; add what you own there.' },
];

export const SCREENS: { id: 'simple' | 'full'; label: string; effect: string }[] = [
  { id: 'full', label: 'Everything', effect: 'Each exercise page shows all of its sections open, and the set logger asks how hard the set felt.' },
  { id: 'simple', label: 'Simple', effect: 'Each exercise page opens with only the photos, the weight and the steps. The rest is folded away, one press from view.' },
];

/** What the app assumes before anyone has answered. */
export const DEFAULT_PROFILE: Profile = { experience: 'some', goal: 'muscle', place: 'gym', care: [], simple: false };

const KEY = 'profile';
const pick = <T extends string>(list: { id: T }[], value: unknown, fallback: T): T => (list.some((x) => x.id === value) ? (value as T) : fallback);

/** The stored answers, or null when the first-run setup has not been finished or skipped. */
export async function loadProfile(db: SQLiteDatabase): Promise<Profile | null> {
  try {
    const raw = await getSetting(db, KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Profile>;
    return {
      experience: pick(EXPERIENCES, p.experience, DEFAULT_PROFILE.experience),
      goal: pick(GOALS, p.goal, DEFAULT_PROFILE.goal),
      place: pick(PLACES, p.place, DEFAULT_PROFILE.place),
      care: Array.isArray(p.care) ? CARE_AREAS.map((a) => a.id).filter((id) => (p.care as string[]).includes(id)) : [],
      simple: p.simple === true,
    };
  } catch {
    return null; // a setting that cannot be read is treated as never set
  }
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile) {
  await setSetting(db, KEY, JSON.stringify(profile));
}

/** One line for the Workout tab: "New to it · Build muscle · A gym". */
export function profileSummary(p: Profile): string {
  const label = <T extends string>(list: { id: T; label: string }[], id: T) => list.find((x) => x.id === id)!.label;
  const care = p.care.length ? ` · care: ${p.care.map((id) => label(CARE_AREAS, id).toLowerCase()).join(', ')}` : '';
  return `${label(EXPERIENCES, p.experience)} · ${label(GOALS, p.goal)} · ${label(PLACES, p.place)}${p.simple ? ' · simple' : ''}${care}`;
}

/**
 * The stored answers, re-read whenever the screen using them comes into focus. Null when the setup
 * has not been done; undefined until the first read comes back.
 */
export function useProfile(): Profile | null | undefined {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadProfile(db).then((p) => {
        if (alive) setProfile(p);
      });
      return () => {
        alive = false;
      };
    }, [db])
  );
  return profile;
}
