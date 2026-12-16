import { exerciseOf, sourceFor } from './catalog';
import { allGroups, wayOf, type Way } from './groups';
import type { Machine } from './machines';

/**
 * Easier and harder versions of a movement, written by hand.
 *
 * A ladder runs from the version a beginner can start on to the hardest one worth aiming for. Each
 * rung names one exercise as `station|exercise` and says, in one sentence, what makes it as hard as
 * it is; the sentence is shown when the rung is offered as the easier or the harder choice.
 *
 * An exercise that is not on a ladder takes the place of the rung on the same station, or failing
 * that the rung that uses the same kind of equipment. A movement with no ladder falls back on the
 * exercise database's own beginner, intermediate and expert labels.
 *
 * scripts/check-catalog.mjs checks that every rung is a real exercise.
 */
export type Rung = { key: string; why: string };

export const LADDERS: Record<string, Rung[]> = {
  pull_up: [
    { key: 'lat_pulldown|wide_overhand', why: 'Seated, and you choose the weight: start well under your body weight.' },
    { key: 'assisted_pullup|pull_up', why: 'The pad carries part of your weight. Take a little help away as the weeks go by.' },
    { key: 'resistance_bands|band_assisted_pull_up', why: 'A band under the knee or foot helps most at the bottom, where the pull is hardest.' },
    { key: 'pullup_bar|chin_up', why: 'Your whole body weight, palms towards you: the biceps help, so it is the easiest full pull.' },
    { key: 'pullup_bar|pullups', why: 'Your whole body weight, palms away.' },
    { key: 'pullup_bar|weighted_pull_ups', why: 'Body weight plus a plate or dumbbell.' },
  ],
  push_up: [
    { key: 'bodyweight|incline_push_up', why: 'Hands on a bench or a bar: the higher the hands, the lighter it is.' },
    { key: 'bodyweight|pushups', why: 'Hands on the floor: you press about two thirds of your body weight.' },
    { key: 'stability_ball|push_ups_with_feet_on_an_exercise_ball', why: 'Feet raised puts more of your weight on the arms, and the ball has to be kept still.' },
    { key: 'bodyweight|single_arm_push_up', why: 'One arm does the work of two.' },
  ],
  bench_press: [
    { key: 'chest_press|seated_press', why: 'The machine guides the path, so there is nothing to balance.' },
    { key: 'smith_machine|bench_press', why: 'A bar on rails: you learn where the bar travels without having to balance it.' },
    { key: 'dumbbells|dumbbell_bench_press', why: 'Each arm balances its own weight. It can start much lighter than a bar.' },
    { key: 'bench_press|barbell_bench_press_medium_grip', why: 'The free bar. It starts at about 20 kg and needs safety bars or someone to spot you.' },
  ],
  dip: [
    { key: 'dip_machine|dip_machine', why: 'Seated, and you choose the weight.' },
    { key: 'bodyweight|bench_dips', why: 'Hands on a bench and feet on the floor: the legs take part of the load.' },
    { key: 'assisted_pullup|triceps_dip', why: 'The pad carries part of your weight.' },
    { key: 'dip_station|dips_triceps_version', why: 'Your whole body weight on parallel bars.' },
    { key: 'dip_station|ring_dips', why: 'The rings move, so every rep has to be balanced as well as pressed.' },
  ],
  squat: [
    { key: 'leg_press|shoulder_width', why: 'Seated with the back supported: nothing to balance, and you choose the weight.' },
    { key: 'bodyweight|bodyweight_squat', why: 'Standing with your body weight only. This is where the movement is learned.' },
    { key: 'kettlebells|goblet_squat', why: 'One weight held at the chest. It keeps you upright and tells you at once when you lean.' },
    { key: 'smith_machine|squat', why: 'A bar on rails: heavier than a goblet squat, without having to balance the bar.' },
    { key: 'power_rack|barbell_squat', why: 'The free bar on your back. Set the safety bars just below your lowest position.' },
    { key: 'power_rack|front_barbell_squat', why: 'The bar on the front of the shoulders needs an upright trunk and supple wrists.' },
  ],
  lunge: [
    { key: 'bodyweight|bodyweight_walking_lunge', why: 'Your body weight only.' },
    { key: 'dumbbells|split_squat_with_dumbbells', why: 'The feet stay where they are, so balance is simple while the dumbbells add load.' },
    { key: 'dumbbells|dumbbell_lunges', why: 'Stepping out and back with dumbbells: each step has to be caught and pushed away.' },
    { key: 'barbell|barbell_lunge', why: 'A bar on the back raises both the load and the balance it takes.' },
  ],
  deadlift: [
    { key: 'cable_station|cable_deadlifts', why: 'Light and smooth: a way to learn the movement before there is real weight in it.' },
    { key: 'lever_deadlift_shrug|leverage_deadlift', why: 'Handles on a lever: the path is fixed and the handles start higher than a bar.' },
    { key: 'trap_bar|trap_bar_deadlift', why: 'You stand inside the bar, so the weight stays in line with your body.' },
    { key: 'barbell|barbell_deadlift', why: 'The bar in front of the shins: the full lift, and the one that asks most of your position.' },
    { key: 'barbell|deficit_deadlift', why: 'Standing on a plate makes the pull longer and the start lower.' },
  ],
  hip_hinge: [
    { key: 'cable_station|pull_through', why: 'The cable pulls your hips back for you: the easiest way to learn to hinge.' },
    { key: 'dumbbells|stiff_legged_dumbbell_deadlift', why: 'Dumbbells hang close to the legs and can start light.' },
    { key: 'barbell|romanian_deadlift', why: 'A bar allows more weight, and has to be kept against the thighs all the way.' },
    { key: 'kettlebells|kettlebell_one_legged_deadlift', why: 'One leg at a time: balance as well as strength.' },
    { key: 'barbell|good_morning', why: 'The bar on the back is the longest lever on the lower back. Go light.' },
  ],
  shoulder_press: [
    { key: 'shoulder_press|seated_press', why: 'The machine guides the path and the back is supported.' },
    { key: 'smith_machine|shoulder_press', why: 'A bar on rails: no balancing, but the path is yours to set up.' },
    { key: 'dumbbells|dumbbell_shoulder_press', why: 'Each arm balances its own weight overhead.' },
    { key: 'barbell|barbell_shoulder_press', why: 'The free bar, standing: the trunk has to hold everything still.' },
    { key: 'bodyweight|handstand_push_ups', why: 'Upside down against a wall, pressing most of your body weight.' },
  ],
  row: [
    { key: 'row_machine|leverage_iso_row', why: 'Chest against the pad: the lower back cannot tire first or help by swinging.' },
    { key: 'seated_row|v_bar', why: 'Seated, but you hold your own trunk upright against the pull.' },
    { key: 'dumbbells|one_arm_dumbbell_row', why: 'A hand and a knee on a bench support you while one arm rows.' },
    { key: 'barbell|bent_over_barbell_row', why: 'You hold the bent-over position yourself, so the lower back works the whole time.' },
  ],
  crunch: [
    { key: 'bodyweight|crunches', why: 'Only the shoulders leave the floor.' },
    { key: 'bodyweight|sit_up', why: 'All the way up: a longer movement.' },
    { key: 'ab_crunch_machine|standard', why: 'Seated, with weight you choose.' },
    { key: 'cable_station|cable_crunch', why: 'Kneeling under a cable: the weight can keep going up.' },
    { key: 'ab_bench|decline_crunch', why: 'Head lower than the hips, so gravity adds load through the whole movement.' },
  ],
  leg_raise: [
    { key: 'bodyweight|bent_knee_hip_raise', why: 'Knees bent: a short lever.' },
    { key: 'bodyweight|reverse_crunch', why: 'The hips curl off the floor at the top.' },
    { key: 'bodyweight|flat_bench_lying_leg_raise', why: 'Legs straight: a long lever.' },
    { key: 'pullup_bar|hanging_leg_raise', why: 'Hanging from a bar: the grip and the whole trunk hold you while the legs lift.' },
  ],
  plank: [
    { key: 'bodyweight|dead_bug', why: 'On your back, so the floor supports you.' },
    { key: 'bodyweight|plank', why: 'Face down on forearms and toes, holding a straight line.' },
    { key: 'bodyweight|side_bridge', why: 'Side on, on one forearm.' },
    { key: 'cable_station|pallof_press', why: 'Standing, resisting a cable that tries to turn you.' },
  ],
  hip_thrust: [
    { key: 'bodyweight|butt_lift_bridge', why: 'On the floor with your body weight only.' },
    { key: 'bodyweight|single_leg_glute_bridge', why: 'One leg does the work of two.' },
    { key: 'barbell|barbell_glute_bridge', why: 'A bar across the hips, shoulders on the floor.' },
    { key: 'barbell|barbell_hip_thrust', why: 'Shoulders on a bench: the hips travel further under the bar.' },
  ],
  leg_curl: [
    { key: 'seated_leg_curl|both_legs', why: 'Seated and strapped in: nothing else has to work.' },
    { key: 'lying_leg_curl|both_legs', why: 'Face down: the hips have to stay on the pad by themselves.' },
    { key: 'stability_ball|ball_leg_curl', why: 'Hips held off the floor while the heels roll a ball in.' },
    { key: 'ghd|glute_ham_raise', why: 'Your whole upper body is the weight.' },
    { key: 'bodyweight|natural_glute_ham_raise', why: 'The same without a machine: ankles held, lowering as slowly as you can.' },
  ],
  back_extension: [
    { key: 'bodyweight|superman', why: 'On the floor: arms and legs lift a little way.' },
    { key: 'back_extension|bodyweight', why: 'On the bench, hinging at the hips with your body weight.' },
    { key: 'back_extension|weighted', why: 'The same holding a plate to the chest.' },
  ],
};

const LEVEL_RANK: Record<string, number> = { beginner: 0, intermediate: 1, expert: 2 };

export type Step = { way: Way; why: string };
export type Steps = {
  easier: Step | null;
  harder: Step | null;
  /** True when the answers come from a hand-written ladder, false when from the database's level labels. */
  ladder: boolean;
};

let index: { ladderOf: Map<string, { rungs: Rung[]; at: number }>; byGroup: Map<string, Rung[][]> } | null = null;

function load() {
  if (index) return index;
  const ladderOf = new Map<string, { rungs: Rung[]; at: number }>();
  const byGroup = new Map<string, Rung[][]>();
  for (const rungs of Object.values(LADDERS)) {
    rungs.forEach((r, at) => ladderOf.set(r.key, { rungs, at }));
    const [station, exercise] = rungs[0].key.split('|');
    const group = wayOf(station, exercise)?.groupId;
    if (group) byGroup.set(group, [...(byGroup.get(group) ?? []), rungs]);
  }
  index = { ladderOf, byGroup };
  return index;
}

const rungWay = (r: Rung): Way | undefined => {
  const [station, exercise] = r.key.split('|');
  return wayOf(station, exercise);
};

/** The nearest rung below or above position `at` that is a real exercise other than the current one. */
function neighbour(rungs: Rung[], at: number, dir: -1 | 1, skip: string): Step | null {
  for (let i = at + dir; i >= 0 && i < rungs.length; i += dir) {
    const way = rungWay(rungs[i]);
    if (way && way.key !== skip) return { way, why: rungs[i].why };
  }
  return null;
}

/**
 * The next easier and next harder version of an exercise. Null on either side means the library
 * has nothing easier, or nothing harder, for this movement.
 */
export function easierHarder(machineId: string, variationId?: string | null): Steps {
  const none: Steps = { easier: null, harder: null, ladder: false };
  const variation = exerciseOf(machineId, variationId ?? null);
  const way = variation ? wayOf(machineId, variation.id) : undefined;
  if (!way) return none;
  const { ladderOf, byGroup } = load();

  // On a ladder: its neighbours.
  const own = ladderOf.get(way.key);
  if (own) return { easier: neighbour(own.rungs, own.at, -1, way.key), harder: neighbour(own.rungs, own.at, 1, way.key), ladder: true };

  const level = LEVEL_RANK[sourceFor(way.variation)?.level ?? ''] ?? 0;
  const levelOf = (r: Rung) => LEVEL_RANK[sourceFor(rungWay(r)?.variation)?.level ?? ''] ?? 0;

  // In a movement that has a ladder: stand on a rung of the same station, else of the same kind of
  // equipment. Among those, the first one the database rates at least as hard as this exercise, else the last.
  for (const rungs of byGroup.get(way.groupId ?? '') ?? []) {
    let same = rungs.map((r, i) => i).filter((i) => rungs[i].key.startsWith(`${machineId}|`));
    if (!same.length) same = rungs.map((r, i) => i).filter((i) => rungWay(rungs[i])?.gear === way.gear);
    if (!same.length) continue;
    const at = same.find((i) => levelOf(rungs[i]) >= level) ?? same[same.length - 1];
    // The rung itself is the same difficulty, so it is not offered as easier or harder.
    return { easier: neighbour(rungs, at, -1, way.key), harder: neighbour(rungs, at, 1, way.key), ladder: true };
  }

  // No ladder. The database's labels are too rough to name a harder exercise, but for one it rates
  // above beginner they can name the movement's most standard beginner version.
  const group = allGroups().find((g) => g.id === way.groupId);
  if (!level || !group) return none;
  const found = group.ways.filter((w) => w.key !== way.key && sourceFor(w.variation)?.level === 'beginner').sort((x, y) => x.rank - y.rank)[0];
  return { easier: found ? { way: found, why: 'The most standard version of this movement that the exercise database rates as a beginner exercise.' } : null, harder: null, ladder: false };
}

/**
 * What to change before changing the exercise: one sentence for "too hard" and one for "too easy",
 * for the kind of load the station has.
 */
export function effortTips(machine: Machine): { hard: string; easy: string } | null {
  const [lo, hi] = machine.repRange;
  const step = machine.weightStep || 2.5;
  switch (machine.load) {
    case 'cardio':
      return null;
    case 'body':
      return {
        hard: 'Do fewer reps in each set and rest longer between sets. Two clean reps are worth more than five rushed ones.',
        easy: 'Slow it down first: three seconds on the way down and a one-second pause at the hardest point.',
      };
    case 'assisted':
      return {
        hard: `Add ${step} kg of help and aim for ${lo} reps. Take the help away again as it gets easier.`,
        easy: `Finish every set at ${hi} reps and the app takes ${step} kg of help away next time.`,
      };
    default:
      return {
        hard: `Take one step off the weight (${step} kg) and aim for ${lo} reps. Clean reps come before weight.`,
        easy: `Finish every set at ${hi} reps and the app raises the weight next time. Until then, lower the weight for a count of three.`,
      };
  }
}
