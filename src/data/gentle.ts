import { sourceFor } from './catalog';
import { allGroups, wayOf, type GearId, type Way } from './groups';

/**
 * Gentle options: which exercises are low-impact, and which ones load a part of the body someone
 * has said needs care.
 *
 * These are rules of thumb by movement and equipment, written for this app. They are not medical
 * advice and no physiotherapist has reviewed them; the app says so wherever it uses them.
 */
export type CareArea = 'knees' | 'shoulders' | 'lower_back';

export const CARE_AREAS: { id: CareArea; label: string; said: string }[] = [
  { id: 'knees', label: 'Knees', said: 'your knees' },
  { id: 'shoulders', label: 'Shoulders', said: 'your shoulders' },
  { id: 'lower_back', label: 'Lower back', said: 'your lower back' },
];

/** avoid: left out of workouts the app drafts. care: offered, with a note to go light. */
export type CareLevel = 'avoid' | 'care';

const FREE: GearId[] = ['barbell', 'smith', 'dumbbell', 'kettlebell'];

type Rule = { level: CareLevel; groups: string[]; gears?: GearId[] };

/** First matching rule wins, so the stricter rules come first. */
const RULES: Record<CareArea, Rule[]> = {
  knees: [
    { level: 'avoid', groups: ['jump', 'lunge', 'olympic', 'leg_extension'] },
    { level: 'avoid', groups: ['squat'], gears: ['barbell', 'smith'] },
    { level: 'care', groups: ['squat', 'conditioning'] },
  ],
  shoulders: [
    { level: 'avoid', groups: ['olympic', 'dip', 'upright_row'] },
    { level: 'avoid', groups: ['shoulder_press'], gears: ['barbell', 'bodyweight'] },
    { level: 'care', groups: ['shoulder_press', 'pullover', 'chest_fly', 'incline_press', 'front_raise'] },
    { level: 'care', groups: ['pull_up'], gears: ['bar'] },
    { level: 'care', groups: ['chest_press'], gears: ['barbell'] },
  ],
  lower_back: [
    { level: 'avoid', groups: ['deadlift', 'olympic', 'swing', 'rollout'] },
    { level: 'avoid', groups: ['hip_hinge'], gears: ['barbell'] },
    { level: 'care', groups: ['hip_hinge', 'twist', 'back_extension'] },
    // Rows and squats done standing with a free weight: the lower back holds the position.
    { level: 'care', groups: ['row', 'squat'], gears: FREE },
  ],
};

/** What to do about it, said once per area on the exercise page. */
export const CARE_NOTE: Record<CareArea, string> = {
  knees: 'Use a light weight, stop the bend before it is uncomfortable, and keep the knees in line with the toes.',
  shoulders: 'Use a light weight, keep the elbows a little in front of the body, and stop short of the top and bottom of the movement.',
  lower_back: 'Use a light weight, tighten the stomach before every rep, and stop as soon as the back starts to round or arch.',
};

/** How one exercise sits with one area: left out, offered with care, or no concern (null). */
export function careLevel(way: Way | undefined, area: CareArea): CareLevel | null {
  if (!way?.groupId) return null;
  for (const rule of RULES[area]) {
    if (rule.groups.includes(way.groupId) && (!rule.gears || rule.gears.includes(way.gear))) return rule.level;
  }
  return null;
}

/** The areas, among those the person named, that this exercise loads. */
export function caresFor(way: Way | undefined, care: CareArea[]): { area: CareArea; level: CareLevel }[] {
  const out: { area: CareArea; level: CareLevel }[] = [];
  for (const area of care) {
    const level = careLevel(way, area);
    if (level) out.push({ area, level });
  }
  return out;
}

/** True when a drafted workout should leave this exercise out for someone with these areas. */
export function leftOut(machineId: string, variationId: string | null | undefined, care: CareArea[]): boolean {
  if (!care.length) return false;
  const way = wayOf(machineId, variationId);
  return care.some((area) => careLevel(way, area) === 'avoid');
}

/**
 * The kinds of equipment the Gentle pages are sorted by. Each is its own list, so what you see is
 * only what you can do with what you have. Barbells, the Smith machine and bars are left out: none
 * of their exercises is gentle.
 */
export type GentleKind = 'bodyweight' | 'dumbbell' | 'kettlebell' | 'band' | 'machine' | 'cable';

export const GENTLE_KINDS: { id: GentleKind; name: string; gym: boolean; about: string }[] = [
  { id: 'bodyweight', name: 'No equipment', gym: false, about: 'Squats, lunges, step-ups, glute bridges, push-ups against a table, and floor work for the stomach.' },
  { id: 'dumbbell', name: 'Dumbbells', gym: false, about: 'Light dumbbells for squats, lunges, rows, presses and curls. Two full water bottles do to begin with.' },
  { id: 'kettlebell', name: 'A kettlebell', gym: false, about: 'One kettlebell for goblet squats, rows and presses on the floor.' },
  { id: 'band', name: 'Resistance bands', gym: false, about: 'Light, quiet and easy on the joints: rows, presses, curls and leg work.' },
  { id: 'machine', name: 'Gym machines', gym: true, about: 'A machine moves the weight along a fixed path, so there is nothing to balance or catch.' },
  { id: 'cable', name: 'Cables', gym: true, about: 'A cable gives a steady pull all the way through the movement, at any weight from very light.' },
];

/** Movements that are never gentle: explosive, heavy on the spine, the whole body weight on the arms, or a load pulled up to the chin. */
const HARD = new Set(['olympic', 'jump', 'swing', 'throw', 'deadlift', 'rollout', 'dip', 'conditioning', 'upright_row']);
/** Kettlebell work the exercise database rates intermediate that is slow and low: rows, and presses lying or sitting. */
const KETTLEBELL_EASY = new Set(['one_arm_kettlebell_row', 'two_arm_kettlebell_row', 'alternating_kettlebell_row', 'one_arm_kettlebell_floor_press', 'kettlebell_seated_press']);

/** Band exercises that also need a barbell or a pull-up bar, so they are not band work you can do anywhere. */
const NEEDS_MORE = new Set(['bench_press_with_bands', 'band_assisted_pull_up']);

const isKind =(gear: GearId): gear is GentleKind => GENTLE_KINDS.some((k) => k.id === gear);

/**
 * Gentle: a beginner exercise with no jumping, throwing or explosive pull, done with your body
 * weight, a dumbbell, a kettlebell, a band, a machine or a cable.
 */
export function isGentle(way: Way, level: string | null | undefined): boolean {
  if (!way.groupId || HARD.has(way.groupId) || !isKind(way.gear)) return false;
  if (/plyo|jump/i.test(way.name) || NEEDS_MORE.has(way.variation.id)) return false;
  if (way.gear === 'kettlebell' && KETTLEBELL_EASY.has(way.variation.id)) return true;
  return !level || level === 'beginner';
}

/** Every gentle exercise done with one kind of equipment. */
export function gentleWays(kind: GentleKind): Way[] {
  return allGroups().flatMap((g) => g.ways.filter((w) => w.gear === kind && isGentle(w, sourceFor(w.variation)?.level)));
}

/** What each area someone named leaves out of the Gentle lists and what it only marks, said on the setup screen. */
export const CARE_EFFECT: Record<CareArea, string> = {
  knees: 'Jumps, lunges, leg extensions and barbell squats are left out. Other squats are marked to go light.',
  shoulders: 'Dips, upright rows, Olympic lifts and barbell or handstand presses are left out. Other presses and flys are marked to go light.',
  lower_back: 'Deadlifts, swings, ab rollouts and barbell good mornings are left out. Rows and squats with a free weight are marked to go light.',
};
