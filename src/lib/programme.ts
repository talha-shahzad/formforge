import type { SQLiteDatabase } from 'expo-sqlite';
import { leftOut, type CareArea } from '@/data/gentle';
import { MACHINE_BY_ID } from '@/data/machines';
import { deleteDayPlan, putDayPlan } from './db';
import { addDays, dateKey, loadDayPlans, parseKey, type DayItem, type DayPlan } from './week';

/**
 * The beginner programme: eight weeks on machines, two or three days a week.
 *
 * Two whole-body sessions, A and B, take turns. Machines only, because a machine guides the
 * movement and needs no spotter. The programme grows in two ways: the app raises each weight when
 * every set reaches the top of its rep range (the autopilot), and the programme itself goes from two
 * sets to three after two weeks and adds one exercise to each session for the last three.
 *
 * Each slot lists machines that do the same job, in order of preference; the first one the gym has
 * is used. A gym that has none of a slot's machines simply has a shorter session.
 */
export const WEEKS = 8;

type Slot = { does: string; machines: string[]; fromWeek?: number };

const SESSION_A: Slot[] = [
  { does: 'Legs', machines: ['leg_press', 'hack_squat'] },
  { does: 'Chest', machines: ['chest_press', 'incline_press', 'pec_deck'] },
  { does: 'Back', machines: ['lat_pulldown', 'assisted_pullup', 'high_row_machine'] },
  { does: 'Shoulders', machines: ['shoulder_press', 'lateral_raise_machine'] },
  { does: 'Back of the thigh', machines: ['seated_leg_curl', 'lying_leg_curl', 'standing_leg_curl'] },
  { does: 'Abs', machines: ['ab_crunch_machine'] },
  { does: 'Calves', machines: ['calf_raise', 'seated_calf_raise'], fromWeek: 6 },
];

const SESSION_B: Slot[] = [
  { does: 'Legs', machines: ['hack_squat', 'leg_press'] },
  { does: 'Back', machines: ['seated_row', 'row_machine', 'tbar_row'] },
  { does: 'Chest', machines: ['pec_deck', 'chest_press', 'incline_press'] },
  { does: 'Front of the thigh', machines: ['leg_extension'] },
  { does: 'Lower back', machines: ['back_extension'] },
  { does: 'Back of the arm', machines: ['triceps_pushdown', 'triceps_machine'] },
  { does: 'Front of the arm', machines: ['preacher_curl_machine'], fromWeek: 6 },
];

/** Sets per exercise in a given week (1 to 8): two while the movements are new, then three. */
export const setsInWeek = (week: number) => (week <= 2 ? 2 : 3);

export type Session = { name: 'A' | 'B'; slots: { does: string; machineId: string }[] };

/**
 * The machines one session uses in a given week, from what the gym has (`gym` null means any
 * machine). A machine that loads a part of the body the person said needs care is passed over for
 * the next one that does the same job, or the slot is dropped.
 */
export function sessionFor(name: 'A' | 'B', week: number, gym: string[] | null, care: CareArea[] = []): Session {
  const slots = [];
  for (const slot of name === 'A' ? SESSION_A : SESSION_B) {
    if ((slot.fromWeek ?? 1) > week) continue;
    const machineId = slot.machines.find((id) => MACHINE_BY_ID[id] && (!gym || gym.includes(id)) && !leftOut(id, null, care));
    if (machineId) slots.push({ does: slot.does, machineId });
  }
  return { name, slots };
}

export type Planned = { date: string; week: number; plan: DayPlan };

/**
 * Every session of the programme on its date. `weekdays` are the training days (1 = Monday to
 * 7 = Sunday). The first session falls on the first training day from `start` onwards, and each week
 * of the programme runs seven days from there.
 */
export function buildProgramme(weekdays: number[], gym: string[] | null, start: string, care: CareArea[] = []): Planned[] {
  const days = [...new Set(weekdays)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  if (!days.length) return [];
  const isTraining = (key: string) => days.includes(((parseKey(key).getDay() + 6) % 7) + 1);
  let first = start;
  while (!isTraining(first)) first = addDays(first, 1);

  const out: Planned[] = [];
  let turn = 0;
  for (let i = 0; i < WEEKS * 7; i++) {
    const date = addDays(first, i);
    if (!isTraining(date)) continue;
    const week = Math.floor(i / 7) + 1;
    const session = sessionFor(turn++ % 2 === 0 ? 'A' : 'B', week, gym, care);
    const items: DayItem[] = session.slots.map((s) => ({ machineId: s.machineId, variationId: null, sets: setsInWeek(week), reps: MACHINE_BY_ID[s.machineId].repRange[1] }));
    if (items.length) out.push({ date, week, plan: { title: `Beginner ${session.name} · week ${week} of ${WEEKS}`, items, from: 'programme' } });
  }
  return out;
}

/**
 * Puts the programme into the calendar. A day you planned yourself is kept; only empty days and days
 * from an earlier run of the programme are written. Returns how many sessions were placed and how
 * many were left out because the day was already yours.
 */
export async function startProgramme(db: SQLiteDatabase, weekdays: number[], gym: string[] | null, care: CareArea[] = [], today = dateKey(new Date())): Promise<{ placed: number; kept: number }> {
  await removeProgramme(db, today);
  const sessions = buildProgramme(weekdays, gym, today, care);
  if (!sessions.length) return { placed: 0, kept: 0 };
  const existing = await loadDayPlans(db, sessions[0].date, sessions[sessions.length - 1].date);
  let placed = 0;
  let kept = 0;
  for (const s of sessions) {
    if (existing[s.date]) {
      kept++;
      continue;
    }
    await putDayPlan(db, s.date, s.plan);
    placed++;
  }
  return { placed, kept };
}

/** How far ahead the programme can reach: its eight weeks plus the days before its first session. */
const REACH = WEEKS * 7 + 7;

/** The programme's sessions from today onwards. Days already past stay as they are, as a record. */
export async function programmeAhead(db: SQLiteDatabase, today = dateKey(new Date())): Promise<string[]> {
  const plans = await loadDayPlans(db, today, addDays(today, REACH));
  return Object.keys(plans).filter((d) => plans[d].from === 'programme');
}

/** Takes the programme's remaining sessions out of the calendar. Returns how many were removed. */
export async function removeProgramme(db: SQLiteDatabase, today = dateKey(new Date())): Promise<number> {
  const dates = await programmeAhead(db, today);
  for (const d of dates) await deleteDayPlan(db, d);
  return dates.length;
}
