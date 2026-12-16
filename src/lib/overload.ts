import type { Machine } from '@/data/machines';
import type { SetRow } from './db';

export type Trend = 'start' | 'up' | 'add_rep' | 'hold' | 'deload' | 'stall';

export type Suggestion = {
  trend: Trend;
  weight: number | null; // kg; null when there is no history yet
  reps: number;
  sets: number;
  headline: string;
  reason: string;
  e1rm: number | null; // best estimated one-rep max from the last session
  lastSession: { date: number; sets: SetRow[] } | null;
};

export function epley(weight: number, reps: number) {
  if (reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function roundToStep(w: number, step: number) {
  if (step <= 0) return Math.round(w * 2) / 2;
  return Math.round(w / step) * step;
}

/** Group a machine's sets (newest first) into sessions, newest first. */
export function groupBySession(sets: SetRow[]) {
  const map = new Map<number, SetRow[]>();
  for (const s of sets) {
    const arr = map.get(s.session_id) ?? [];
    arr.push(s);
    map.set(s.session_id, arr);
  }
  return [...map.values()]
    .map((arr) => arr.sort((a, b) => a.created_at - b.created_at))
    .sort((a, b) => b[0].created_at - a[0].created_at);
}

export function bestE1rm(sets: SetRow[]) {
  return sets.reduce((m, s) => Math.max(m, epley(s.weight, s.reps)), 0);
}

/**
 * Double-progression autopilot.
 * - Hit the top of the rep range on every work set at the top weight -> add one step of weight, drop to the bottom of the range.
 * - Inside the range -> same weight, add a rep.
 * - Below the range -> hold once; miss twice in a row -> deload 10%.
 * - Three sessions without an e1RM gain -> flag a stall.
 * Assisted machines invert "up": less assistance is harder.
 * Body-weight exercises are logged as the weight added, so with none added the advice is about reps alone.
 */
export function suggestNext(machine: Machine, history: SetRow[]): Suggestion {
  const [lo, hi] = machine.repRange;
  const assisted = machine.load === 'assisted';
  const body = machine.load === 'body';
  const step = machine.weightStep || 2.5;
  const sessions = groupBySession(history);

  if (machine.load === 'cardio') {
    return {
      trend: 'start',
      weight: null,
      reps: 0,
      sets: 1,
      headline: 'Steady 20 to 30 minutes',
      reason: 'Cardio machines are logged by time. Log minutes as reps and leave weight at 0.',
      e1rm: null,
      lastSession: null,
    };
  }

  if (sessions.length === 0) {
    return {
      trend: 'start',
      weight: null,
      reps: hi,
      sets: 3,
      headline: body ? `Aim for ${hi} clean reps` : `Find a weight for ${hi} clean reps`,
      reason: body
        ? `No history yet. Stop when your form slips, or at ${hi}. Log what you did and the autopilot takes over from the next visit.`
        : `No history yet. Pick a load you could do about ${hi + 2} times, and stop at ${hi}. Log it and the autopilot takes over from the next visit.`,
      e1rm: null,
      lastSession: null,
    };
  }

  const last = sessions[0];
  const topWeight = assisted ? Math.min(...last.map((s) => s.weight)) : Math.max(...last.map((s) => s.weight));
  const topSets = last.filter((s) => s.weight === topWeight);
  const minReps = Math.min(...topSets.map((s) => s.reps));
  const maxReps = Math.max(...topSets.map((s) => s.reps));
  const e1 = bestE1rm(last);
  const setsTarget = Math.min(5, Math.max(3, topSets.length));
  // With no weight added to a body-weight exercise there is no load to name, lower or hold.
  const unloaded = body && topWeight === 0;
  const atLoad = unloaded ? '' : body ? ` with ${topWeight} kg added` : ` at ${topWeight} kg`;

  // Stall check over the last three sessions.
  let stalled = false;
  if (sessions.length >= 3) {
    const e = sessions.slice(0, 3).map(bestE1rm);
    stalled = e[0] <= e[1] * 1.005 && e[1] <= e[2] * 1.005;
  }

  const prevMissed = sessions.length >= 2 && Math.min(...sessions[1].map((s) => s.reps)) < lo;

  if (minReps < lo) {
    if (prevMissed && !unloaded) {
      const w = roundToStep(assisted ? topWeight * 1.1 : topWeight * 0.9, step);
      return {
        trend: 'deload',
        weight: w,
        reps: lo,
        sets: setsTarget,
        headline: assisted ? `Deload: ${w} kg assistance` : `Deload to ${w} kg`,
        reason: `You finished below ${lo} reps two visits in a row at ${topWeight} kg. Drop about 10%, rebuild to ${hi} reps, then climb again.`,
        e1rm: e1,
        lastSession: { date: last[0].created_at, sets: last },
      };
    }
    return {
      trend: 'hold',
      weight: topWeight,
      reps: lo,
      sets: setsTarget,
      headline: unloaded ? `Hit ${lo}+ reps on every set` : `Hold ${topWeight} kg, hit ${lo}+ reps`,
      reason: unloaded
        ? `Last time the weakest set was ${minReps} reps. Get every set to at least ${lo} before moving on. Rest longer between sets if you need to.`
        : `Last time the weakest set${atLoad} was ${minReps} reps. Stay here and get every set to at least ${lo}. If it slips again the autopilot will deload.`,
      e1rm: e1,
      lastSession: { date: last[0].created_at, sets: last },
    };
  }

  if (minReps >= hi) {
    const w = roundToStep(assisted ? Math.max(0, topWeight - step) : topWeight + step, step);
    return {
      trend: stalled ? 'stall' : 'up',
      weight: w,
      reps: lo,
      sets: setsTarget,
      headline: assisted ? `Less help: ${w} kg assistance` : body ? `Add weight: ${w} kg` : `Go up to ${w} kg`,
      reason: `Every set${atLoad} hit ${hi} reps. ${body ? `Hold ${step} kg more (a plate, a dumbbell or a loaded backpack)` : `Add ${step} kg`} and reset to ${lo} reps.${stalled ? ' Your estimated 1RM has been flat for three visits, so the jump matters; sleep and food first.' : ''}`,
      e1rm: e1,
      lastSession: { date: last[0].created_at, sets: last },
    };
  }

  const targetReps = Math.min(hi, minReps + 1);
  return {
    trend: stalled ? 'stall' : 'add_rep',
    weight: topWeight,
    reps: targetReps,
    sets: setsTarget,
    headline: unloaded ? `${targetReps} reps on every set` : `${topWeight} kg for ${targetReps} reps`,
    reason: stalled
      ? `Your estimated 1RM has not moved in three visits. Try ${targetReps} reps on every set, or swap the rep range for two weeks.`
      : `Last visit: ${minReps} to ${maxReps} reps${atLoad}. Bring the weakest set up to ${targetReps}; when every set reaches ${hi}, ${unloaded ? 'it is time to add weight' : 'the weight goes up'}.`,
    e1rm: e1,
    lastSession: { date: last[0].created_at, sets: last },
  };
}

export function trendLabel(t: Trend) {
  switch (t) {
    case 'up':
      return 'Increase';
    case 'add_rep':
      return 'Add a rep';
    case 'hold':
      return 'Hold';
    case 'deload':
      return 'Deload';
    case 'stall':
      return 'Stalled';
    default:
      return 'Starting point';
  }
}
