import type { Machine } from '@/data/machines';
import type { SetRow } from './db';
import { kg } from './format';

/**
 * Progress in a sentence, for someone who does not read charts: how today's best compares with a
 * few weeks ago, and a nudge when the weight has been ready to go up for a while.
 */
export type Progress = {
  /** "You lift 5 kg more on this than 4 weeks ago." Null when there is nothing to compare. */
  change: string | null;
  /** Whether that change is forward, level or back, for the colour of its mark. */
  direction: 'up' | 'level' | 'down' | 'first';
  /** A push to move on, when the last three visits were all easy. */
  nudge: string | null;
};

const DAY = 86_400_000;

/** "4 weeks earlier", "9 days earlier", "the day before". */
function ago(from: number, to: number): string {
  const days = Math.max(1, Math.round((to - from) / DAY));
  if (days === 1) return 'the day before';
  if (days < 14) return `${days} days earlier`;
  return `${Math.round(days / 7)} weeks earlier`;
}

/**
 * `sessions` is one exercise's history, newest first, each session oldest set first (as
 * groupBySession returns it). The comparison is with the visit closest to four weeks before the
 * latest one, or the first visit when the history is shorter than that.
 */
export function progressOf(machine: Machine, sessions: SetRow[][]): Progress {
  const none: Progress = { change: null, direction: 'first', nudge: null };
  if (machine.load === 'cardio' || sessions.length === 0) return none;
  if (sessions.length === 1) return { change: 'This was your first visit. After the next one, this line shows how far you have come.', direction: 'first', nudge: null };

  const assisted = machine.load === 'assisted';
  const hi = machine.repRange[1];
  // The hardest set of a visit: most weight (least help on an assisted machine), then most reps.
  const best = (list: SetRow[]) =>
    list.reduce((m, s) => {
      const harder = assisted ? s.weight < m.weight : s.weight > m.weight;
      return harder || (s.weight === m.weight && s.reps > m.reps) ? s : m;
    });

  const latest = sessions[0];
  const when = latest[0].created_at;
  const target = when - 28 * DAY;
  // Among earlier visits, the one closest to four weeks back; ties go to the older one.
  const reference = sessions.slice(1).reduce((pick, s) => (Math.abs(s[0].created_at - target) <= Math.abs(pick[0].created_at - target) ? s : pick));
  const now = best(latest);
  const then = best(reference);
  const span = ago(reference[0].created_at, when);
  // Positive when today's set was harder.
  const gained = assisted ? then.weight - now.weight : now.weight - then.weight;

  let change: string;
  let direction: Progress['direction'];
  if (gained > 0) {
    direction = 'up';
    change = assisted ? `You need ${kg(gained)} less help than ${span} (${kg(then.weight)} then, ${kg(now.weight)} now).` : `You lift ${kg(gained)} more on this than ${span} (${kg(then.weight)} then, ${kg(now.weight)} now).`;
  } else if (gained < 0) {
    direction = 'down';
    change = `${assisted ? `${kg(-gained)} more help` : `${kg(-gained)} lighter`} than ${span}. That is normal after a break or a planned step back, and it returns quickly.`;
  } else if (now.reps > then.reps) {
    direction = 'up';
    const more = now.reps - then.reps;
    change = now.weight > 0 ? `Same weight as ${span}, and ${more} more rep${more === 1 ? '' : 's'} with it (${then.reps} then, ${now.reps} now).` : `${more} more rep${more === 1 ? '' : 's'} than ${span} (${then.reps} then, ${now.reps} now).`;
  } else if (now.reps < then.reps) {
    direction = 'down';
    change = `${then.reps - now.reps} fewer rep${then.reps - now.reps === 1 ? '' : 's'} than ${span} at the same weight. One slower day changes nothing.`;
  } else {
    direction = 'level';
    change = `The same as ${span}: ${now.weight > 0 ? `${kg(now.weight)} for ${now.reps}` : `${now.reps} reps`}.${now.reps < hi ? ' Aim for one more rep next time.' : ''}`;
  }

  // Three visits running where every set reached the top of the range at the same weight: time to move on.
  let nudge: string | null = null;
  if (sessions.length >= 3) {
    const three = sessions.slice(0, 3);
    const tops = three.map(best);
    const sameWeight = tops.every((t) => t.weight === tops[0].weight);
    const allAtTop = three.every((list) => list.filter((s) => s.weight === best(list).weight).every((s) => s.reps >= hi));
    const allEasy = three.every((list) => list.every((s) => s.rpe != null && s.rpe <= 7));
    if (sameWeight && allAtTop) {
      nudge = tops[0].weight > 0 || assisted ? `Three visits in a row at ${hi} reps with ${kg(tops[0].weight)}${assisted ? ' of help' : ''}. You are ready for ${assisted ? 'less help' : 'more weight'}: the target above already asks for it.` : `Three visits in a row at ${hi} reps. Time for the next step up, further down this page.`;
    } else if (allEasy) {
      nudge = 'You marked every set of the last three visits as easy (7 or lower). Add a step of weight next time.';
    }
  }
  return { change, direction, nudge };
}

/**
 * "Trained 2 days this week, 1 day last week.", from the number of days with logged sets in a week
 * and in the week before it. `current` is false when the week on show is not the present one.
 */
export function weekLine(trained: number, before: number, current = true): string {
  const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
  const [here, there] = current ? ['this week', 'last week'] : ['that week', 'the week before'];
  if (trained === 0 && before === 0) return current ? 'No training logged this week or last.' : 'No training logged that week or the week before.';
  if (trained === 0) return `Nothing logged ${current ? 'yet this week' : 'that week'}. You trained ${days(before)} ${there}.`;
  return `Trained ${days(trained)} ${here}${before ? `, ${days(before)} ${there}` : ''}.`;
}
