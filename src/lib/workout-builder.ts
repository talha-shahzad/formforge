import { exerciseTitle, variationsFor } from '@/data/catalog';
import { leftOut, type CareArea } from '@/data/gentle';
import { allGroups, wayKey, type GearId, type Way } from '@/data/groups';
import { MACHINE_BY_ID, type Machine } from '@/data/machines';
import { MUSCLES, type MuscleId } from '@/data/muscles';
import type { SetRow } from './db';
import { suggestNext, type Suggestion } from './overload';
import { freshnessScore, type MuscleState } from './recovery';

export type PlanItem = {
  machineId: string;
  /**
   * The exercise, when the plan names one. Plans built from a gym's machines leave it out and mean
   * each machine's main exercise.
   */
  variationId?: string | null;
  sets: number;
  reps: number;
  weight: number | null;
  why: string;
  suggestion: Suggestion;
};

export type WorkoutPlan = {
  title: string;
  focus: string;
  items: PlanItem[];
  createdAt: number;
  /** The equipment the plan was built for. Absent when it was built from the gym's machines. */
  kit?: GearId[];
};

export type Focus = 'auto' | 'push' | 'pull' | 'legs' | 'core' | 'full';

const FOCUS_MUSCLES: Record<Exclude<Focus, 'auto'>, MuscleId[]> = {
  push: ['chest', 'front_delts', 'side_delts', 'triceps'],
  pull: ['lats', 'upper_back', 'rear_delts', 'biceps', 'traps'],
  legs: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'],
  core: ['abs', 'obliques', 'lower_back'],
  full: ['chest', 'lats', 'quads', 'hamstrings', 'glutes', 'front_delts', 'upper_back', 'abs'],
};

/**
 * The movements an equipment plan is built from and how much each is favoured, so the big lifts
 * lead and isolation work fills in. Movements not listed (Olympic lifts, jumps, wrist work) are
 * never prescribed.
 */
const PLAN_WEIGHT: Record<string, number> = {
  chest_press: 0.3,
  shoulder_press: 0.3,
  pull_up: 0.3,
  row: 0.3,
  squat: 0.3,
  lunge: 0.25,
  hip_hinge: 0.25,
  deadlift: 0.2,
  hip_thrust: 0.2,
  crunch: 0.2,
  plank: 0.15,
  incline_press: 0.1,
  dip: 0.1,
  lateral_raise: 0.1,
  leg_curl: 0.1,
  leg_raise: 0.1,
  back_extension: 0.1,
  chest_fly: 0.05,
  rear_delt: 0.05,
  biceps_curl: 0.05,
  triceps_extension: 0.05,
  close_grip_press: 0.05,
  calf_raise: 0.05,
  twist: 0.05,
  upright_row: 0,
  glute_kickback: 0,
};

/** What a plan item is stored and counted under: the station, or the station and exercise when it names one. */
export const itemKey = (item: Pick<PlanItem, 'machineId' | 'variationId'>) => (item.variationId ? wayKey(item.machineId, item.variationId) : item.machineId);

/** Sets logged so far for a plan item. Sets logged before the app tracked exercises count as the station's main exercise. */
export function setsDone(item: Pick<PlanItem, 'machineId' | 'variationId'>, sets: SetRow[]) {
  if (!item.variationId) return sets.filter((s) => s.machine_id === item.machineId).length;
  const main = variationsFor(item.machineId)[0]?.id;
  return sets.filter((s) => s.machine_id === item.machineId && (s.variation_id ?? main) === item.variationId).length;
}

/** Sets grouped by what a plan item counts: every set under its station and exercise, and the main exercise's sets under the station alone. */
export function historyByItem(sets: SetRow[]) {
  const out: Record<string, SetRow[]> = {};
  for (const s of sets) {
    const main = variationsFor(s.machine_id)[0]?.id;
    const variation = s.variation_id ?? main;
    if (variation) (out[wayKey(s.machine_id, variation)] ??= []).push(s);
    if (variation === main) (out[s.machine_id] ??= []).push(s);
  }
  return out;
}

function daysSince(ts: number | undefined, now: number) {
  if (!ts) return 30;
  return (now - ts) / 86_400_000;
}

type Candidate = {
  key: string;
  machine: Machine;
  variationId: string | null;
  primary: MuscleId[];
  secondary: MuscleId[];
  /** Added to the score: compound machines, or a movement's weight in an equipment plan. */
  bonus: number;
  last: number | undefined;
};

const newest = (sets: SetRow[] | undefined) => (sets?.length ? Math.max(...sets.map((s) => s.created_at)) : undefined);

/**
 * Build a workout from what the user actually has.
 *
 * From a gym: one candidate per machine. From a list of equipment (`kit`): one candidate per
 * movement, the most standard exercise that equipment allows.
 *
 * Scoring per candidate: freshness of its primary muscles (recovery map) + how long since it was
 * last trained (novelty) + fit with the chosen focus. Then pick greedily while limiting each
 * primary muscle to two movements so the session stays balanced.
 */
export function buildWorkout(opts: {
  /** Machines in the gym. Ignored when `kit` is given. */
  available: string[];
  /** Build from these kinds of equipment instead of from the gym's machines. */
  kit?: GearId[];
  /** Movements the user removed from this plan. Only used with `kit`. */
  skipGroups?: string[];
  recovery: MuscleState[];
  /** From historyByItem. */
  history: Record<string, SetRow[]>;
  lastTrained: Record<string, number>;
  focus: Focus;
  count?: number;
  now?: number;
  /** Parts of the body to go easy on: movements that load them most are not offered. */
  care?: CareArea[];
}): WorkoutPlan {
  const now = opts.now ?? Date.now();
  const count = opts.count ?? 6;
  const care = opts.care ?? [];

  let candidates: Candidate[];
  if (opts.kit) {
    const kit = opts.kit;
    const skip = new Set(opts.skipGroups ?? []);
    candidates = [];
    for (const group of allGroups()) {
      const bonus = PLAN_WEIGHT[group.id];
      if (bonus == null || skip.has(group.id)) continue;
      const way = group.ways.find((w) => kit.includes(w.gear) && !leftOut(w.machineId, w.variation.id, care));
      const machine = way && MACHINE_BY_ID[way.machineId];
      if (!way || !machine) continue;
      candidates.push({ key: way.key, machine, variationId: way.variation.id, primary: way.variation.primary, secondary: way.variation.secondary, bonus, last: newest(opts.history[way.key]) });
    }
  } else {
    // Multi-purpose stations (dumbbells, a cable machine) have no single exercise to prescribe, so a gym plan is built from the rest.
    candidates = opts.available
      .map((id) => MACHINE_BY_ID[id])
      .filter((m): m is Machine => !!m && m.category !== 'cardio' && !m.multi && !leftOut(m.id, null, care))
      .map((m) => ({ key: m.id, machine: m, variationId: null, primary: m.primary, secondary: m.secondary, bonus: m.primary.length + m.secondary.length >= 3 ? 0.15 : 0, last: opts.lastTrained[m.id] }));
  }

  let focus = opts.focus;
  if (focus === 'auto') {
    // Pick the focus whose muscles are freshest on average.
    const scores = (['push', 'pull', 'legs'] as const).map((f) => ({ f, s: freshnessScore(opts.recovery, FOCUS_MUSCLES[f]) }));
    scores.sort((a, b) => b.s - a.s);
    const spread = scores[0].s - scores[scores.length - 1].s;
    focus = spread < 0.12 ? 'full' : scores[0].f;
  }
  const focusMuscles = new Set(FOCUS_MUSCLES[focus]);

  const scored = candidates.map((c) => {
    const fresh = freshnessScore(opts.recovery, c.primary);
    const novelty = Math.min(1, daysSince(c.last, now) / 7);
    const focusFit = c.primary.some((p) => focusMuscles.has(p)) ? 1 : c.secondary.some((p) => focusMuscles.has(p)) ? 0.35 : 0;
    const score = fresh * 1.4 + novelty * 0.6 + focusFit * 1.2 + c.bonus;
    return { c, fresh, novelty, focusFit, score };
  });
  scored.sort((a, b) => b.score - a.score);

  const coverage = new Map<MuscleId, number>();
  const chosen: typeof scored = [];
  // Pass 1: candidates whose primary muscles match the focus. Pass 2: secondary matches.
  // For full body, anything that is fresh.
  const minFit = focus === 'full' ? [0, 0] : [1, 0.35];
  for (const [pass, fit] of minFit.entries()) {
    // For a focused day, only fall back to secondary-muscle matches when the list is very short.
    if (pass === 1 && focus !== 'full' && chosen.length >= 3) break;
    for (const s of scored) {
      if (chosen.length >= count) break;
      if (chosen.includes(s)) continue;
      if (s.focusFit < fit) continue;
      if (s.fresh < 0.25) continue; // muscle still fatigued, skip it entirely
      const over = s.c.primary.some((p) => (coverage.get(p) ?? 0) >= 2);
      if (over) continue;
      chosen.push(s);
      s.c.primary.forEach((p) => coverage.set(p, (coverage.get(p) ?? 0) + 1));
    }
  }

  const items: PlanItem[] = chosen.map((s) => {
    const suggestion = suggestNext(s.c.machine, opts.history[s.c.key] ?? []);
    const whyParts: string[] = [];
    if (s.fresh > 0.85) whyParts.push(`${s.c.primary.map((p) => MUSCLES[p].name.toLowerCase()).join(' and ')} fully recovered`);
    else if (s.fresh > 0.5) whyParts.push('mostly recovered');
    if (s.novelty >= 1) whyParts.push(s.c.last ? 'not trained for a week' : 'never logged yet');
    else if (s.novelty > 0.4) whyParts.push(`${Math.round(s.novelty * 7)} days since last time`);
    return {
      machineId: s.c.machine.id,
      variationId: s.c.variationId,
      sets: suggestion.sets,
      reps: suggestion.reps,
      weight: suggestion.weight,
      why: whyParts.join(', ') || "fits today's focus",
      suggestion,
    };
  });

  const titles: Record<Exclude<Focus, 'auto'>, string> = { push: 'Push day', pull: 'Pull day', legs: 'Leg day', core: 'Abs & core', full: 'Full body' };
  return { title: titles[focus], focus, items, createdAt: now, kit: opts.kit };
}

/** The same slot in the plan, done another way: a different exercise, usually with other equipment. */
export function swapItem(item: PlanItem, way: Way, history: SetRow[]): PlanItem {
  const machine = MACHINE_BY_ID[way.machineId];
  const suggestion = suggestNext(machine, history);
  const was = exerciseTitle(item.machineId, item.variationId).title;
  return { machineId: way.machineId, variationId: way.variation.id, sets: suggestion.sets, reps: suggestion.reps, weight: suggestion.weight, why: `swapped in for ${was}`, suggestion };
}
