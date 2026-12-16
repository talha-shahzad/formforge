import type { Machine } from '@/data/machines';

/**
 * Finding a first weight on an exercise nobody has logged yet: try a light one, say how it felt,
 * and the next try moves up or down until one is hard at the end but finished. Pure logic, no UI.
 */
export type Feel = 'easy' | 'right' | 'hard';
export type Trial = { weight: number; feel: Feel };
export type Step = {
  weight: number;
  done: boolean;
  /**
   * Set when the guide stopped short of "hard at the end":
   *  lightest  even the lightest setting was too hard
   *  light     it ran out of tries while everything was still easy
   */
  note?: 'lightest' | 'light';
};

/** After this many tries the guide settles on the best it has rather than go on. */
const MAX_TRIES = 6;

/** Free weights that come in one piece: the lightest version a gym usually has, in kg. */
const FIRST_FREE: Record<string, number> = {
  dumbbells: 5,
  kettlebells: 8,
  ez_bar: 10,
  barbell: 20,
  bench_press: 20,
  power_rack: 20,
  lifting_platform: 20,
  trap_bar: 20,
};

/** The least each of those can weigh: a bar cannot weigh less than itself. */
const LIGHTEST_FREE: Record<string, number> = { ...FIRST_FREE, dumbbells: 2.5, kettlebells: 4 };
/** The most help an assisted machine is asked for. */
const MOST_HELP = 80;

/** Whether the guide applies: there has to be a weight to choose. */
export function hasStartingWeight(machine: Machine): boolean {
  return machine.load !== 'cardio' && machine.load !== 'body';
}

const stepOf = (machine: Machine) => machine.weightStep || 2.5;

/** The lightest weight worth trying first. */
export function firstTry(machine: Machine): number {
  const step = stepOf(machine);
  switch (machine.load) {
    case 'assisted':
      // More assistance is easier, so the first try has a lot of it.
      return 40;
    case 'plate':
      return 0; // the machine's own arms or sled, nothing added
    case 'free':
      return FIRST_FREE[machine.id] ?? step * 2;
    default:
      return step * 2;
  }
}

/** How to say "set this weight" for the kind of equipment. */
export function settingText(machine: Machine, weight: number): string {
  if (machine.load === 'assisted') return `Set the assistance to ${weight} kg`;
  if (machine.load === 'plate') return weight === 0 ? 'Use the machine with no plates added' : `Load ${weight} kg of plates in total`;
  if (machine.id === 'dumbbells') return `Pick up a pair of ${weight} kg dumbbells`;
  if (machine.id === 'kettlebells') return `Pick up a ${weight} kg kettlebell`;
  if (machine.load === 'free' && weight === FIRST_FREE[machine.id] && weight === 20) return 'Use the bar with no plates on it (about 20 kg)';
  if (machine.load === 'free') return `Make the total ${weight} kg`;
  return `Set the weight to ${weight} kg`;
}

/**
 * What to try next, given every try so far. `done` means this is the starting weight.
 * Works on "difficulty", which rises with the weight, except on an assisted machine where it rises
 * as the assistance comes down.
 */
export function nextStep(machine: Machine, trials: Trial[]): Step {
  if (trials.length === 0) return { weight: firstTry(machine), done: false };
  const step = stepOf(machine);
  const sign = machine.load === 'assisted' ? -1 : 1;
  // The lightest setting there is: nothing added on a plate-loaded machine, the bar itself, one plate of a stack.
  const least = machine.load === 'plate' || machine.load === 'assisted' ? 0 : machine.load === 'free' ? (LIGHTEST_FREE[machine.id] ?? step) : step;
  // Harder is +step in difficulty; the result stays between the lightest setting and (for assistance) the most help.
  const harder = (weight: number, steps: number) => Math.min(machine.load === 'assisted' ? MOST_HELP : Infinity, Math.max(least, +(weight + sign * steps * step).toFixed(2)));
  const difficulty = (weight: number) => sign * weight;

  const last = trials[trials.length - 1];
  if (last.feel === 'right') return { weight: last.weight, done: true };

  const easy = trials.filter((t) => t.feel === 'easy');
  const hard = trials.filter((t) => t.feel === 'hard');
  const top = easy.length ? easy.reduce((a, b) => (difficulty(b.weight) > difficulty(a.weight) ? b : a)).weight : null;
  const cap = hard.length ? hard.reduce((a, b) => (difficulty(b.weight) < difficulty(a.weight) ? b : a)).weight : null;

  if (top != null && cap != null) {
    const gap = Math.round(Math.abs(cap - top) / step);
    // One step apart: the heavier was too much, so start on the lighter and let it grow.
    if (gap <= 1 || trials.length >= MAX_TRIES) return { weight: top, done: true };
    return { weight: harder(top, Math.floor(gap / 2)), done: false };
  }
  if (cap != null) {
    // Only "too hard" so far: come down a step, or stop at the lightest there is.
    const lighter = harder(cap, -1);
    if (lighter === cap) return { weight: cap, done: true, note: 'lightest' };
    if (trials.length >= MAX_TRIES) return { weight: lighter, done: true };
    return { weight: lighter, done: false };
  }
  // Only "easy" so far: go up by a quarter of the weight, and never by less than two steps.
  if (trials.length >= MAX_TRIES) return { weight: top!, done: true, note: 'light' };
  return { weight: harder(top!, Math.max(2, Math.round((top! * 0.25) / step))), done: false };
}
