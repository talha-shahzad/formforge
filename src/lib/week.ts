import type { SQLiteDatabase } from 'expo-sqlite';
import { exerciseOf, variationsFor } from '@/data/catalog';
import { MACHINE_BY_ID } from '@/data/machines';
import { deleteDayPlan, getDayPlanRows, getSetsBetween, putDayPlan, type SetRow } from './db';
import { suggestNext } from './overload';
import { historyByItem, itemKey, type PlanItem, type WorkoutPlan } from './workout-builder';

/**
 * The week planner. Each calendar date holds its own planned workout, so Monday this week and
 * Monday next week are separate things: changing or copying one never touches the other.
 * What was actually done on a day is read from the logged sets, not stored here.
 */
export type DayItem = {
  machineId: string;
  variationId?: string | null;
  sets: number;
  reps: number;
  /** A weight set by a programme (home dumbbells or kettlebell), in kg. Absent where the autopilot decides. */
  weight?: number;
};

export type DayPlan = {
  title: string;
  items: DayItem[];
  /** Who put it there: you, a copy of last week, or a programme. */
  from: 'you' | 'copy' | 'programme';
};

/* ---------- dates, as local calendar days ---------- */

const two = (n: number) => String(n).padStart(2, '0');
/** 2026-12-14 for a Date, in the phone's own time zone. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const parseKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (key: string, n: number) => {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
/** The Monday of the week a date falls in. */
export const mondayOf = (key: string) => {
  const d = parseKey(key);
  return addDays(key, -((d.getDay() + 6) % 7));
};
/** The seven dates of the week that starts on this Monday. */
export const weekOf = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));
export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Mon 14 Dec". */
export const dayLabel = (key: string) => {
  const d = parseKey(key);
  return `${DAY_SHORT[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
/** "14 to 20 Dec", or "28 Dec to 3 Jan" across a month end. */
export const weekLabel = (monday: string) => {
  const a = parseKey(monday);
  const b = parseKey(addDays(monday, 6));
  return a.getMonth() === b.getMonth() ? `${a.getDate()} to ${b.getDate()} ${MONTHS[b.getMonth()]}` : `${a.getDate()} ${MONTHS[a.getMonth()]} to ${b.getDate()} ${MONTHS[b.getMonth()]}`;
};

/* ---------- stored plans ---------- */

function read(raw: string): DayPlan | null {
  try {
    const p = JSON.parse(raw) as Partial<DayPlan>;
    if (!Array.isArray(p.items)) return null;
    const items = p.items.filter((i) => i && MACHINE_BY_ID[i.machineId] && i.sets > 0);
    return { title: typeof p.title === 'string' && p.title ? p.title : 'Workout', items, from: p.from === 'copy' || p.from === 'programme' ? p.from : 'you' };
  } catch {
    return null; // a plan that cannot be read is treated as no plan
  }
}

/** The plans of every date from `from` to `to`, both included. Dates with nothing planned are absent. */
export async function loadDayPlans(db: SQLiteDatabase, from: string, to: string): Promise<Record<string, DayPlan>> {
  const out: Record<string, DayPlan> = {};
  for (const row of await getDayPlanRows(db, from, to)) {
    const plan = read(row.plan);
    if (plan && plan.items.length) out[row.date] = plan;
  }
  return out;
}

/** Saves a day's plan. A plan with no exercises left clears the day. */
export async function saveDayPlan(db: SQLiteDatabase, date: string, plan: DayPlan) {
  if (plan.items.length === 0) await deleteDayPlan(db, date);
  else await putDayPlan(db, date, plan);
}

export const clearDay = deleteDayPlan;

/**
 * Fills the empty days of one week from the same weekdays of the week before. Days that already
 * have a plan are left alone. Returns how many days were filled.
 */
export async function copyLastWeek(db: SQLiteDatabase, monday: string): Promise<number> {
  const before = await loadDayPlans(db, addDays(monday, -7), addDays(monday, -1));
  const now = await loadDayPlans(db, monday, addDays(monday, 6));
  let filled = 0;
  for (const [date, plan] of Object.entries(before)) {
    const target = addDays(date, 7);
    if (now[target]) continue;
    await putDayPlan(db, target, { ...plan, from: 'copy' } satisfies DayPlan);
    filled++;
  }
  return filled;
}

/* ---------- from a plan to a workout, and back ---------- */

/** A built workout, kept as a day's plan: the exercises and their sets, without the targets (those are worked out on the day). */
export function fromWorkout(plan: WorkoutPlan): DayPlan {
  return { title: plan.title, from: 'you', items: plan.items.map((i) => ({ machineId: i.machineId, variationId: i.variationId ?? null, sets: i.sets, reps: i.reps })) };
}

/** A day's plan as a workout to start now: each exercise gets its target from that exercise's own history. */
export function toWorkout(day: DayPlan, recentSets: SetRow[], now = Date.now()): WorkoutPlan {
  const history = historyByItem(recentSets);
  const items: PlanItem[] = [];
  for (const item of day.items) {
    const machine = MACHINE_BY_ID[item.machineId];
    if (!machine) continue;
    const suggestion = suggestNext(machine, history[itemKey(item)] ?? []);
    // A home exercise from a programme keeps the programme's reps (and weight, when it sets one):
    // its week-by-week schedule is the progression there, not the autopilot.
    const scheduled = day.from === 'programme' && (machine.load === 'body' || item.weight != null);
    items.push({
      machineId: item.machineId,
      variationId: item.variationId ?? null,
      sets: item.sets,
      reps: scheduled ? item.reps : suggestion.reps || item.reps,
      weight: item.weight ?? suggestion.weight,
      why: day.from === 'programme' ? 'from your programme' : 'planned for today',
      suggestion,
    });
  }
  return { title: day.title, focus: 'planned', items, createdAt: now };
}

/** A new item for a day's plan: three sets at the top of the station's rep range. */
export function newItem(machineId: string, variationId?: string | null): DayItem | null {
  const machine = MACHINE_BY_ID[machineId];
  if (!machine) return null;
  const cardio = machine.load === 'cardio';
  return { machineId, variationId: variationId ?? null, sets: cardio ? 1 : 3, reps: cardio ? 20 : machine.repRange[1] };
}

export const sameItem = (a: DayItem, b: DayItem) => a.machineId === b.machineId && (exerciseOf(a.machineId, a.variationId)?.id ?? null) === (exerciseOf(b.machineId, b.variationId)?.id ?? null);

/* ---------- looking back ---------- */

export type DoneExercise = {
  machineId: string;
  variationId: string | null;
  sets: number;
  /** The heaviest set of the day, and the most reps done at that weight. */
  best: { weight: number; reps: number };
  /** Change in that best weight since the last earlier day the exercise was done, in kg. Null when there is no earlier day. */
  change: number | null;
};

const startOf = (key: string) => parseKey(key).getTime();

/** For each date in a range that has logged sets, how many sets were logged. Used to mark days as done. */
export async function setsPerDay(db: SQLiteDatabase, from: string, to: string): Promise<Record<string, number>> {
  const sets = await getSetsBetween(db, startOf(from), startOf(addDays(to, 1)));
  const out: Record<string, number> = {};
  for (const s of sets) {
    const key = dateKey(new Date(s.created_at));
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

/** What was done on one date: each exercise with its best set and how that compares with the time before. */
export async function doneOn(db: SQLiteDatabase, date: string): Promise<DoneExercise[]> {
  const start = startOf(date);
  const [day, earlier] = await Promise.all([getSetsBetween(db, start, startOf(addDays(date, 1))), getSetsBetween(db, start - 120 * 86_400_000, start)]);
  const exerciseKey = (s: SetRow) => `${s.machine_id}|${s.variation_id ?? variationsFor(s.machine_id)[0]?.id ?? ''}`;
  const heaviest = (list: SetRow[]) => list.reduce((m, s) => (s.weight > m.weight || (s.weight === m.weight && s.reps > m.reps) ? { weight: s.weight, reps: s.reps } : m), { weight: -1, reps: 0 });

  const groups = new Map<string, SetRow[]>();
  for (const s of day) groups.set(exerciseKey(s), [...(groups.get(exerciseKey(s)) ?? []), s]);

  return [...groups.entries()].map(([key, list]) => {
    const best = heaviest(list);
    // The last earlier calendar day this exercise was done.
    const past = earlier.filter((s) => exerciseKey(s) === key);
    const lastDay = past.length ? dateKey(new Date(past[past.length - 1].created_at)) : null;
    const before = lastDay ? heaviest(past.filter((s) => dateKey(new Date(s.created_at)) === lastDay)) : null;
    return { machineId: list[0].machine_id, variationId: list[0].variation_id, sets: list.length, best, change: before ? +(best.weight - before.weight).toFixed(2) : null };
  });
}
