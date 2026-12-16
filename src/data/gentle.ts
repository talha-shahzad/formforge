import { wayOf, type GearId, type Way } from './groups';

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

/** Movements that are never gentle: explosive, heavy on the spine, or the whole body weight on the arms. */
const HARD = new Set(['olympic', 'jump', 'swing', 'throw', 'deadlift', 'rollout', 'dip', 'conditioning', 'lunge']);
/** Without equipment, only work done lying or kneeling on the floor counts as gentle. */
const FLOOR = new Set(['plank', 'crunch', 'leg_raise', 'hip_thrust', 'glute_kickback', 'leg_curl', 'back_extension']);

/**
 * Gentle: a beginner exercise that is guided or on the floor, with nothing to catch,
 * balance overhead or jump. Guided machines, cables and bands qualify; free weights do not.
 */
export function isGentle(way: Way, level: string | null | undefined): boolean {
  if (!way.groupId || HARD.has(way.groupId)) return false;
  if (level && level !== 'beginner') return false;
  if (way.gear === 'machine' || way.gear === 'cable' || way.gear === 'band') return true;
  return way.gear === 'bodyweight' && FLOOR.has(way.groupId);
}
