import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { exerciseOf } from '@/data/catalog';
import { leftOut, type CareArea } from '@/data/gentle';
import { MACHINE_BY_ID } from '@/data/machines';
import { deleteDayPlan, getSetting, putDayPlan, setSetting } from './db';
import { addDays, dateKey, loadDayPlans, parseKey, type DayItem, type DayPlan } from './week';

/**
 * The programmes: eight weeks each, written into the week planner as ordinary days.
 *
 *  gym         Beginner at the gym. Two whole-body machine sessions, A and B, take turns. A machine
 *              guides the movement and needs no spotter. It grows in two ways: the autopilot raises
 *              each weight when every set reaches the top of its rep range, and the programme goes
 *              from two sets to three after two weeks and adds one exercise to each session for the
 *              last three. The weights ahead are forecast in forecast.ts.
 *  women_home  Women at home: the floor, a chair or sofa, and a stair, with a pair of dumbbells or a
 *              kettlebell if there is one (or water bottles or a backpack in their place). More legs,
 *              glutes and core than upper body, and higher reps, for toning and fitness rather than
 *              size. The programme itself sets the sets, reps and weight of each week, and swaps in a
 *              harder version of a movement when the easy one has done its job.
 *
 * Only one programme runs at a time: starting one takes the other's remaining days out.
 */
export const WEEKS = 8;

export type ProgrammeId = 'gym' | 'women_home';

export type ProgrammeInfo = {
  id: ProgrammeId;
  /** The category's name, as on its tab. */
  name: string;
  /** What a planned day is called: "Beginner A · week 3 of 8". */
  dayTitle: string;
  summary: string;
  /** How many training days a week it takes. */
  minDays: number;
  maxDays: number;
  /** How it gets harder, one line per stage. */
  grows: string[];
};

export const PROGRAMMES: ProgrammeInfo[] = [
  {
    id: 'gym',
    name: 'Beginner · gym',
    dayTitle: 'Beginner',
    summary: 'Eight weeks on machines for someone starting out. Two whole-body sessions take turns, so every muscle is trained each time you go and no single day is long. Below each exercise: the weight and reps to use this week, next week and in a month.',
    minDays: 2,
    maxDays: 3,
    grows: [
      'Weeks 1 and 2: two sets of each exercise, to learn the movements.',
      'Weeks 3 to 5: three sets.',
      'Weeks 6 to 8: three sets, and one more exercise in each session.',
      'Every visit: one more rep than last time. When every set reaches the top of the range, the weight goes up one step and the reps start again from the bottom.',
    ],
  },
  {
    id: 'women_home',
    name: 'Women · at home',
    dayTitle: 'At home',
    summary: 'Eight weeks at home: the floor, a chair or sofa and a stair, plus dumbbells or a kettlebell if you have them. Built for toning and fitness rather than size: more legs, glutes and core, light upper body, and higher reps. Each session takes about 25 minutes.',
    minDays: 2,
    maxDays: 4,
    grows: [
      'Weeks 1 and 2: two sets, to learn each movement.',
      'Weeks 3 and 4: three sets, a few more reps, and chair dips for the back of the arms.',
      'Weeks 5 and 6: more reps, a one-leg bridge in place of the two-leg one, and a short burst for the heart at the end of each session.',
      'Weeks 7 and 8: the most reps, and walking lunges in place of step-ups.',
      'With dumbbells or a kettlebell: the weighted exercises follow the same fortnights, and go up one weight from week 5 with fewer reps, then build the reps again. If the last reps of a set feel easy, use the next weight up sooner; if you cannot finish a set, go one down.',
    ],
  },
];

export const programmeInfo = (id: ProgrammeId) => PROGRAMMES.find((p) => p.id === id)!;

/* ---------- the sessions ---------- */

/** A gym slot lists machines that do the same job, in order of preference; the first one the gym has is used. */
type GymSlot = { does: string; machines: string[]; fromWeek?: number };

const GYM_A: GymSlot[] = [
  { does: 'Legs', machines: ['leg_press', 'hack_squat'] },
  { does: 'Chest', machines: ['chest_press', 'incline_press', 'pec_deck'] },
  { does: 'Back', machines: ['lat_pulldown', 'assisted_pullup', 'high_row_machine'] },
  { does: 'Shoulders', machines: ['shoulder_press', 'lateral_raise_machine'] },
  { does: 'Back of the thigh', machines: ['seated_leg_curl', 'lying_leg_curl', 'standing_leg_curl'] },
  { does: 'Abs', machines: ['ab_crunch_machine'] },
  { does: 'Calves', machines: ['calf_raise', 'seated_calf_raise'], fromWeek: 6 },
];

const GYM_B: GymSlot[] = [
  { does: 'Legs', machines: ['hack_squat', 'leg_press'] },
  { does: 'Back', machines: ['seated_row', 'row_machine', 'tbar_row'] },
  { does: 'Chest', machines: ['pec_deck', 'chest_press', 'incline_press'] },
  { does: 'Front of the thigh', machines: ['leg_extension'] },
  { does: 'Lower back', machines: ['back_extension'] },
  { does: 'Back of the arm', machines: ['triceps_pushdown', 'triceps_machine'] },
  { does: 'Front of the arm', machines: ['preacher_curl_machine'], fromWeek: 6 },
];

/** Sets per gym exercise in a given week (1 to 8): two while the movements are new, then three. */
export const setsInWeek = (week: number) => (week <= 2 ? 2 : 3);

/**
 * A home slot is one movement whose version, sets and reps change by week. Each stage runs from its
 * `from` week until the next stage. `each` means the reps are counted on each side.
 * Every exercise is on the Bodyweight station, so its photos, steps and muscles are in the library.
 */
type Stage = { from: number; exercise: string; sets: number; reps: number; each?: boolean; station?: string; kg?: number };
type HomeSlot = { does: string; stages: Stage[]; dumbbells?: Stage[]; kettlebell?: Stage[] };

/** What there is at home to lift: nothing, a pair of dumbbells, or one kettlebell. */
export type HomeKit = 'none' | 'dumbbells' | 'kettlebell';

export const HOME_KITS: { id: HomeKit; label: string; effect: string }[] = [
  { id: 'none', label: 'Nothing', effect: 'Body weight only: more reps each fortnight, and harder versions later on.' },
  {
    id: 'dumbbells',
    label: 'Dumbbells',
    effect: 'Squats, floor presses, step-ups, rows, kickbacks and a Romanian deadlift with a pair of dumbbells, starting light and going up a weight from week 5. No dumbbells? Filled water bottles (a 1.5-litre bottle weighs about 1.5 kg), bags of rice or full tins work for the lighter weights.',
  },
  {
    id: 'kettlebell',
    label: 'A kettlebell',
    effect: 'Goblet squats, floor presses and rows with one kettlebell, going up a size from week 5. No kettlebell? A backpack with books in it, or a large water bottle held by its top, works the same way.',
  },
];

const DB = 'dumbbells';
const KB = 'kettlebells';
/** Weighted stages: two weeks to learn the movement, two with more reps, then a heavier weight and fewer reps, then more reps again. */
const weighted = (station: string, exercise: string, kg: [number, number], reps: [number, number], each = false, last?: string): Stage[] => [
  { from: 1, station, exercise, sets: 2, reps: reps[0], kg: kg[0], each },
  { from: 3, station, exercise, sets: 3, reps: reps[1], kg: kg[0], each },
  { from: 5, station, exercise, sets: 3, reps: reps[0], kg: kg[1], each },
  { from: 7, station, exercise: last ?? exercise, sets: 3, reps: reps[1], kg: kg[1], each },
];

const HOME_A: HomeSlot[] = [
  {
    does: 'Legs and glutes',
    stages: [
      { from: 1, exercise: 'bodyweight_squat', sets: 2, reps: 10 },
      { from: 3, exercise: 'bodyweight_squat', sets: 3, reps: 12 },
      { from: 5, exercise: 'bodyweight_squat', sets: 3, reps: 15 },
      { from: 7, exercise: 'bodyweight_squat', sets: 3, reps: 20 },
    ],
    dumbbells: weighted(DB, 'dumbbell_squat', [4, 6], [10, 12]),
    kettlebell: weighted(KB, 'goblet_squat', [6, 8], [10, 12]),
  },
  {
    does: 'Glutes',
    stages: [
      { from: 1, exercise: 'butt_lift_bridge', sets: 2, reps: 12 },
      { from: 3, exercise: 'butt_lift_bridge', sets: 3, reps: 15 },
      { from: 5, exercise: 'single_leg_glute_bridge', sets: 3, reps: 8, each: true },
      { from: 7, exercise: 'single_leg_glute_bridge', sets: 3, reps: 10, each: true },
    ],
  },
  {
    does: 'Chest and arms',
    stages: [
      { from: 1, exercise: 'incline_push_up', sets: 2, reps: 6 },
      { from: 3, exercise: 'incline_push_up', sets: 3, reps: 8 },
      { from: 5, exercise: 'incline_push_up', sets: 3, reps: 10 },
      { from: 7, exercise: 'incline_push_up', sets: 3, reps: 12 },
    ],
    dumbbells: weighted(DB, 'dumbbell_floor_press', [3, 5], [10, 12]),
    kettlebell: weighted(KB, 'one_arm_kettlebell_floor_press', [4, 6], [8, 10], true),
  },
  {
    does: 'Core',
    stages: [
      { from: 1, exercise: 'dead_bug', sets: 2, reps: 6, each: true },
      { from: 3, exercise: 'dead_bug', sets: 3, reps: 8, each: true },
      { from: 5, exercise: 'dead_bug', sets: 3, reps: 10, each: true },
      { from: 7, exercise: 'dead_bug', sets: 3, reps: 12, each: true },
    ],
  },
  {
    does: 'Heart rate',
    stages: [
      { from: 5, exercise: 'mountain_climbers', sets: 3, reps: 16 },
      { from: 7, exercise: 'mountain_climbers', sets: 3, reps: 20 },
    ],
  },
];

const HOME_B: HomeSlot[] = [
  {
    does: 'Legs and glutes',
    stages: [
      { from: 1, exercise: 'step_up_with_knee_raise', sets: 2, reps: 8, each: true },
      { from: 3, exercise: 'step_up_with_knee_raise', sets: 3, reps: 10, each: true },
      { from: 5, exercise: 'step_up_with_knee_raise', sets: 3, reps: 12, each: true },
      { from: 7, exercise: 'bodyweight_walking_lunge', sets: 3, reps: 10, each: true },
    ],
    dumbbells: weighted(DB, 'dumbbell_step_ups', [3, 5], [8, 10], true, 'dumbbell_rear_lunge'),
  },
  {
    does: 'Glutes',
    stages: [
      { from: 1, exercise: 'glute_kickback', sets: 2, reps: 10, each: true },
      { from: 3, exercise: 'glute_kickback', sets: 3, reps: 12, each: true },
      { from: 5, exercise: 'glute_kickback', sets: 3, reps: 15, each: true },
      { from: 7, exercise: 'glute_kickback', sets: 3, reps: 20, each: true },
    ],
    dumbbells: weighted(DB, 'stiff_legged_dumbbell_deadlift', [4, 6], [10, 12]),
  },
  {
    does: 'Back',
    stages: [
      { from: 1, exercise: 'superman', sets: 2, reps: 8 },
      { from: 3, exercise: 'superman', sets: 3, reps: 10 },
      { from: 5, exercise: 'superman', sets: 3, reps: 12 },
      { from: 7, exercise: 'superman', sets: 3, reps: 15 },
    ],
    dumbbells: weighted(DB, 'one_arm_dumbbell_row', [4, 6], [10, 12], true),
    kettlebell: weighted(KB, 'one_arm_kettlebell_row', [6, 8], [10, 12], true),
  },
  {
    does: 'Back of the arm',
    stages: [
      { from: 3, exercise: 'bench_dips', sets: 2, reps: 6 },
      { from: 5, exercise: 'bench_dips', sets: 3, reps: 8 },
      { from: 7, exercise: 'bench_dips', sets: 3, reps: 10 },
    ],
    dumbbells: [
      { from: 3, station: DB, exercise: 'tricep_dumbbell_kickback', sets: 2, reps: 10, kg: 2 },
      { from: 5, station: DB, exercise: 'tricep_dumbbell_kickback', sets: 3, reps: 12, kg: 2 },
      { from: 7, station: DB, exercise: 'tricep_dumbbell_kickback', sets: 3, reps: 10, kg: 3 },
    ],
  },
  {
    does: 'Core',
    stages: [
      { from: 1, exercise: 'reverse_crunch', sets: 2, reps: 8 },
      { from: 3, exercise: 'reverse_crunch', sets: 3, reps: 10 },
      { from: 5, exercise: 'reverse_crunch', sets: 3, reps: 12 },
      { from: 7, exercise: 'reverse_crunch', sets: 3, reps: 15 },
    ],
  },
  {
    does: 'Heart rate',
    stages: [
      { from: 5, exercise: 'star_jump', sets: 3, reps: 20 },
      { from: 7, exercise: 'star_jump', sets: 3, reps: 30 },
    ],
  },
];

/** Where each body-weight home exercise is done: on the mat. Weighted ones name their station. */
const HOME_STATION = 'bodyweight';

/** Things a home exercise needs that a reader might not guess from its name. */
export const HOME_NOTES: Record<string, string> = {
  incline_push_up: 'Hands on a sturdy table, the kitchen counter or the arm of a sofa. The higher the hands, the easier it is.',
  step_up_with_knee_raise: 'On the bottom stair, or a step that will not slide.',
  bench_dips: 'Hands on the edge of a sturdy chair pushed against a wall.',
  mountain_climbers: 'Count every knee that comes forward.',
  star_jump: 'Jumping jacks. On a hard floor, wear trainers.',
  dumbbell_squat: 'A dumbbell in each hand, arms hanging at your sides.',
  dumbbell_floor_press: 'Lying on your back on the floor: no bench needed.',
  dumbbell_step_ups: 'On the bottom stair, a dumbbell in each hand.',
  dumbbell_rear_lunge: 'Step back rather than forward: it is kinder to the knees.',
  stiff_legged_dumbbell_deadlift: 'Knees soft, push the hips back and keep the back flat; stop when you feel the back of the thighs stretch.',
  one_arm_dumbbell_row: 'One hand and knee on a chair or sofa.',
  one_arm_kettlebell_row: 'One hand on a chair or sofa.',
  goblet_squat: 'Hold the kettlebell by its horns against your chest.',
  one_arm_kettlebell_floor_press: 'Lying on your back on the floor: no bench needed.',
};

/** "4 kg each hand" for a pair of dumbbells, "8 kg" for a kettlebell. */
export const homeWeightText = (machineId: string, kg: number) => (machineId === DB ? `${kg} kg each hand` : `${kg} kg`);

export type SessionItem = {
  does: string;
  machineId: string;
  /** The exercise, when the programme names one; null means the machine's main exercise. */
  variationId: string | null;
  sets: number;
  reps: number;
  /** Reps counted on each side. */
  each: boolean;
  /** The weight the programme sets, in kg: home exercises with dumbbells or a kettlebell. Null where the autopilot or body weight decides. */
  weight: number | null;
};

export type Session = { name: 'A' | 'B'; items: SessionItem[] };

const stageAt = (stages: Stage[], week: number) => [...stages].reverse().find((s) => s.from <= week) ?? null;

/**
 * A home movement in a given week: the weighted version when there is one for what you have, else
 * the body-weight one. A version that loads a part of the body that needs care falls back to the
 * next, or the movement is left out.
 */
function homeItem(slot: HomeSlot, week: number, kit: HomeKit, care: CareArea[]): SessionItem | null {
  for (const stages of [kit === 'none' ? undefined : slot[kit], slot.stages]) {
    const stage = stages && stageAt(stages, week);
    if (!stage) continue;
    const station = stage.station ?? HOME_STATION;
    if (!exerciseOf(station, stage.exercise) || leftOut(station, stage.exercise, care)) continue;
    return { does: slot.does, machineId: station, variationId: stage.exercise, sets: stage.sets, reps: stage.reps, each: !!stage.each, weight: stage.kg ?? null };
  }
  return null;
}

/**
 * One session of a programme in a given week, from what the gym has (`gym` null means any machine;
 * the home programme needs none). A movement that loads a part of the body the person said needs
 * care is passed over for the next machine that does the same job, or left out.
 */
export function sessionFor(id: ProgrammeId, name: 'A' | 'B', week: number, gym: string[] | null, care: CareArea[] = [], kit: HomeKit = 'none'): Session {
  const items: SessionItem[] = [];
  if (id === 'gym') {
    for (const slot of name === 'A' ? GYM_A : GYM_B) {
      if ((slot.fromWeek ?? 1) > week) continue;
      const machineId = slot.machines.find((m) => MACHINE_BY_ID[m] && (!gym || gym.includes(m)) && !leftOut(m, null, care));
      if (machineId) items.push({ does: slot.does, machineId, variationId: null, sets: setsInWeek(week), reps: MACHINE_BY_ID[machineId].repRange[1], each: false, weight: null });
    }
  } else {
    for (const slot of name === 'A' ? HOME_A : HOME_B) {
      const item = homeItem(slot, week, kit, care);
      if (item) items.push(item);
    }
  }
  return { name, items };
}

/** A home movement week by week, for the programme page: what it is, how many, and where it changes version. */
export function homeSchedule(name: 'A' | 'B', care: CareArea[] = [], kit: HomeKit = 'none'): { does: string; weeks: (SessionItem | null)[] }[] {
  return (name === 'A' ? HOME_A : HOME_B)
    .map((slot) => ({
      does: slot.does,
      weeks: Array.from({ length: WEEKS }, (_, i) => homeItem(slot, i + 1, kit, care)),
    }))
    .filter((row) => row.weeks.some(Boolean));
}

/* ---------- in the calendar ---------- */

export type Planned = { date: string; week: number; session: 'A' | 'B'; plan: DayPlan };

/**
 * Every session of a programme on its date. `weekdays` are the training days (1 = Monday to
 * 7 = Sunday). The first session falls on the first training day from `start` onwards, and each week
 * of the programme runs seven days from there.
 */
export function buildProgramme(id: ProgrammeId, weekdays: number[], gym: string[] | null, start: string, care: CareArea[] = [], kit: HomeKit = 'none'): Planned[] {
  const days = [...new Set(weekdays)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  if (!days.length) return [];
  const first = firstSession(days, start);
  const info = programmeInfo(id);
  const out: Planned[] = [];
  let turn = 0;
  for (let i = 0; i < WEEKS * 7; i++) {
    const date = addDays(first, i);
    if (!isTraining(days, date)) continue;
    const week = Math.floor(i / 7) + 1;
    const name = turn++ % 2 === 0 ? 'A' : 'B';
    const session = sessionFor(id, name, week, gym, care, kit);
    const items: DayItem[] = session.items.map((s) => ({ machineId: s.machineId, variationId: s.variationId, sets: s.sets, reps: s.reps, ...(s.weight != null ? { weight: s.weight } : {}) }));
    if (items.length) out.push({ date, week, session: name, plan: { title: `${info.dayTitle} ${name} · week ${week} of ${WEEKS}`, items, from: 'programme' } });
  }
  return out;
}

const isTraining = (days: number[], key: string) => days.includes(((parseKey(key).getDay() + 6) % 7) + 1);
const firstSession = (days: number[], start: string) => {
  let first = start;
  while (!isTraining(days, first)) first = addDays(first, 1);
  return first;
};

/** The programme that is running: which one, its first session and its training days. */
export type Run = { id: ProgrammeId; start: string; days: number[]; kit: HomeKit };

const RUN_KEY = 'programme_run';

export async function loadRun(db: SQLiteDatabase): Promise<Run | null> {
  try {
    const raw = await getSetting(db, RUN_KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as Partial<Run>;
    if ((r.id !== 'gym' && r.id !== 'women_home') || typeof r.start !== 'string' || !Array.isArray(r.days)) return null;
    return { id: r.id, start: r.start, days: r.days.filter((d) => typeof d === 'number'), kit: HOME_KITS.some((k) => k.id === r.kit) ? (r.kit as HomeKit) : 'none' };
  } catch {
    return null;
  }
}

/** The week of the programme a date falls in, 1 to 8, or null before it starts and after it ends. */
export function weekOfRun(run: Run, date: string): number | null {
  const days = Math.round((parseKey(date).getTime() - parseKey(run.start).getTime()) / 86_400_000);
  if (days < 0) return null;
  const week = Math.floor(days / 7) + 1;
  return week > WEEKS ? null : week;
}

/**
 * Puts a programme into the calendar. A day you planned yourself is kept; only empty days and days
 * from an earlier run of a programme are written. Returns how many sessions were placed and how many
 * were left out because the day was already yours.
 */
export async function startProgramme(db: SQLiteDatabase, id: ProgrammeId, weekdays: number[], gym: string[] | null, care: CareArea[] = [], kit: HomeKit = 'none', today = dateKey(new Date())): Promise<{ placed: number; kept: number }> {
  await removeProgramme(db, today);
  const sessions = buildProgramme(id, weekdays, gym, today, care, kit);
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
  await setSetting(db, RUN_KEY, JSON.stringify({ id, start: sessions[0].date, days: weekdays, kit } satisfies Run));
  return { placed, kept };
}

/** How far ahead a programme can reach: its eight weeks plus the days before its first session. */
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
  await setSetting(db, RUN_KEY, '');
  return dates.length;
}

/**
 * This week's target for a home exercise, when the home programme is running and has it this week:
 * the programme, not the autopilot, sets the reps of a body-weight exercise.
 */
export function homeTarget(run: Run | null, machineId: string, variationId: string | null | undefined, today = dateKey(new Date()), care: CareArea[] = []): (SessionItem & { week: number }) | null {
  if (!run || run.id !== 'women_home' || ![HOME_STATION, DB, KB].includes(machineId)) return null;
  const week = weekOfRun(run, today);
  if (!week) return null;
  for (const name of ['A', 'B'] as const) {
    const item = sessionFor('women_home', name, week, null, care, run.kit).items.find((i) => i.machineId === machineId && i.variationId === (variationId ?? null));
    if (item) return { ...item, week };
  }
  return null;
}

/** The running programme, re-read when the screen comes into focus. Null when none runs; undefined until read. */
export function useRun(): Run | null | undefined {
  const db = useSQLiteContext();
  const [run, setRun] = useState<Run | null | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadRun(db).then((r) => {
        if (alive) setRun(r);
      });
      return () => {
        alive = false;
      };
    }, [db])
  );
  return run;
}
