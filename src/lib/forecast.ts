import type { Machine } from '@/data/machines';
import type { SetRow } from './db';
import { suggestNext } from './overload';
import { setsInWeek, WEEKS } from './programme';
import { firstTry } from './starting-weight';

/**
 * The weights ahead: for one machine in the gym programme, the weight and reps of each week to come,
 * if every visit goes to plan.
 *
 * It follows the autopilot's own rule (overload.ts), one visit at a time: one more rep than last
 * time, and when the reps reach the top of the range, one step more weight and back to the bottom of
 * the range (one step less help on an assisted machine). It starts from the autopilot's target when
 * there is history; with none, from the light first try of the starting-weight guide, marked as a
 * guess. Logging a session moves the start, so the whole forecast is worked out again from what was
 * actually lifted, a missed rep included.
 */
export type Target = { weight: number; reps: number; sets: number };

export type Forecast = {
  /** Week number (1 to 8) to the target of that week's first visit. Weeks without a visit are left out. */
  byWeek: Record<number, Target>;
  /** True when there is no history yet, so the first weight is the guide's light first try. */
  guess: boolean;
};

/**
 * `visits` are the programme weeks of this machine's visits still to come, in order, one entry per
 * visit (a week with two visits appears twice).
 */
export function forecastWeights(machine: Machine, history: SetRow[], visits: number[]): Forecast {
  const [lo, hi] = machine.repRange;
  const step = machine.weightStep || 2.5;
  const assisted = machine.load === 'assisted';
  const s = suggestNext(machine, history);
  const guess = s.weight == null;
  let weight = s.weight ?? firstTry(machine);
  let reps = s.reps || hi;
  const byWeek: Record<number, Target> = {};
  for (const week of visits) {
    byWeek[week] ??= { weight, reps, sets: setsInWeek(week) };
    if (reps >= hi) {
      weight = assisted ? Math.max(0, weight - step) : weight + step;
      reps = lo;
    } else {
      reps += 1;
    }
  }
  return { byWeek, guess };
}

/** The target for a week: that week's, or failing that the next week that has a visit, or the last one. */
export function targetFor(forecast: Forecast, week: number): Target | null {
  for (let w = week; w <= WEEKS; w++) if (forecast.byWeek[w]) return forecast.byWeek[w];
  for (let w = week - 1; w >= 1; w--) if (forecast.byWeek[w]) return forecast.byWeek[w];
  return null;
}

/**
 * The weeks to show: this week, next week, a month on, and the last week, without repeats or weeks
 * past the end. Labelled from where the person is now.
 */
export function milestones(current: number, running: boolean): { week: number; label: string }[] {
  const out: { week: number; label: string }[] = [];
  const add = (week: number, label: string) => {
    if (week >= 1 && week <= WEEKS && !out.some((m) => m.week === week)) out.push({ week, label });
  };
  if (running) {
    add(current, 'This week');
    add(current + 1, 'Next week');
    add(current + 4, 'In a month');
  } else {
    add(1, 'Week 1');
    add(2, 'Week 2');
    add(5, 'Week 5');
  }
  add(WEEKS, `Week ${WEEKS}`);
  return out;
}
