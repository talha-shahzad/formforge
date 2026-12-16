import { wayOf, type GearId, type Way } from './groups';

/**
 * "Something feels wrong": what people most often report on each movement, what to change, and an
 * exercise to move to if the change does not help. Written by hand for this app.
 *
 * Each entry belongs to a movement (the groups in generated-groups.ts), so it serves every exercise
 * of that movement. `swap` names one exercise as `station|exercise`; scripts/check-catalog.mjs
 * checks that it exists. An entry whose swap is the exercise being looked at is shown without it.
 *
 * This is coaching, not medicine: every list ends with the same line about pain (PAIN_LINE).
 */
export type Trouble = {
  /** What the person feels, in their words. */
  feel: string;
  /** What to change. */
  fix: string;
  swap?: string;
  /** Why the swap helps. */
  why?: string;
};

export const PAIN_LINE = 'Sharp pain, pain inside a joint, numbness or dizziness that does not pass: stop this exercise for today. If it comes back, see a doctor or physiotherapist before training it again.';

const PRESS: Trouble[] = [
  {
    feel: 'I feel it in my shoulders, not my chest',
    fix: 'Pull the shoulder blades back and down before the first rep and keep them there. Let the elbows travel about half-way out from your sides, not straight out. Lower only until the upper arms are level with the chest.',
    swap: 'chest_press|neutral',
    why: 'Palms facing each other is the easiest position for the shoulder.',
  },
  {
    feel: 'My wrists bend back',
    fix: 'Hold the handle low in the palm, over the forearm bone, and squeeze it hard. The knuckles point where you are pushing.',
    swap: 'dumbbells|dumbbell_bench_press_with_neutral_grip',
    why: 'With the palms turned in, the wrist stays straight by itself.',
  },
  {
    feel: 'One arm pushes ahead of the other',
    fix: 'Slow down and make both hands arrive together. Take weight off until they do.',
    swap: 'dumbbells|dumbbell_bench_press',
    why: 'With a dumbbell in each hand, each arm has to do its own share.',
  },
];

const HINGE: Trouble[] = [
  {
    feel: 'I feel it in my lower back, not my legs',
    fix: 'Push the hips back as if closing a door with them, keep the weight touching the legs, and keep the back flat like a table top. Stop the moment the back starts to round.',
    swap: 'cable_station|pull_through',
    why: 'The cable pulls the hips back for you, which teaches the movement with almost no load on the spine.',
  },
  {
    feel: 'The weight drifts away from my legs',
    fix: 'Pull the bar or dumbbells into your thighs the whole way, as if shaving your legs with them. The further forward the weight is, the harder the lower back works.',
  },
];

const ABS: Trouble[] = [
  {
    feel: 'I feel it in my neck',
    fix: 'Rest the fingertips beside the head without pulling, keep a fist of space under the chin, and lift the ribs, not the head.',
    swap: 'ab_crunch_machine|standard',
    why: 'Seated in the machine, the neck has nothing to hold up.',
  },
  {
    feel: 'My lower back lifts off the floor',
    fix: 'Press the lower back flat before every rep. Bend the knees or shorten the movement until it stays down.',
    swap: 'bodyweight|bent_knee_hip_raise',
    why: 'Bent knees make the legs a shorter, lighter lever.',
  },
];

/** By movement. A movement that shares another's answers points at the same list. */
const BY_GROUP: Record<string, Trouble[]> = {
  chest_press: PRESS,
  incline_press: PRESS,
  decline_press: PRESS,
  close_grip_press: PRESS,
  chest_fly: [
    {
      feel: 'It pulls at the front of my shoulder',
      fix: 'Open the arms only until the hands are level with the chest. Keep a soft bend in the elbows and do not let them drop behind the body.',
      swap: 'chest_press|seated_press',
      why: 'A press trains the same muscle with far less stretch on the shoulder.',
    },
  ],
  dip: [
    {
      feel: 'It hurts at the front of my shoulder or in my chest bone',
      fix: 'Do not sink lower than the point where the upper arms are level. Keep the shoulders down, away from the ears.',
      swap: 'dip_machine|dip_machine',
      why: 'Seated, you choose a weight below your body weight and a depth that suits you.',
    },
  ],
  shoulder_press: [
    {
      feel: 'My lower back arches',
      fix: 'Tighten the stomach and the buttocks before pressing and keep the ribs down. If it still arches, the weight is too heavy.',
      swap: 'shoulder_press|seated_press',
      why: 'The back rest holds the trunk, so only the arms move.',
    },
    {
      feel: 'It pinches at the top of my shoulder',
      fix: 'Keep the elbows slightly in front of the body instead of straight out to the sides, and stop just short of locking out.',
      swap: 'shoulder_press|neutral',
      why: 'Palms facing each other gives the shoulder the most room.',
    },
  ],
  lateral_raise: [
    {
      feel: 'I feel it in my neck',
      fix: 'Keep the shoulders down, away from the ears, and stop at shoulder height. Lead with the elbows, not the hands. Use less weight than you think you need.',
      swap: 'lateral_raise_machine|lateral_raise',
      why: 'Pads on the arms take the hands, and the shrug, out of it.',
    },
    {
      feel: 'I have to swing to lift it',
      fix: 'The weight is too heavy. Halve it, stand tall, and take two seconds up and three down.',
      swap: 'cable_station|cable_seated_lateral_raise',
      why: 'Seated, there is nothing to swing with.',
    },
  ],
  pull_up: [
    {
      feel: 'I feel it in my arms, not my back',
      fix: 'Start every rep by pulling the shoulder blades down, then drive the elbows to your sides as if into your back pockets. Hold the bar with the fingers like hooks instead of squeezing it.',
      swap: 'high_row_machine|leverage_high_row',
      why: 'Handles on levers make it easier to feel the back do the work.',
    },
    {
      feel: 'I lean back and swing',
      fix: 'The weight is too heavy. Sit tall with a slight lean, lock the thighs under the pads, and pull to the top of the chest.',
      swap: 'lat_pulldown|v_bar',
      why: 'A close grip with the palms facing is the strongest and steadiest.',
    },
  ],
  row: [
    {
      feel: 'I feel it in my lower back',
      fix: 'Keep the chest up and stop rocking: the trunk stays still while the arms move. Take weight off.',
      swap: 'row_machine|leverage_iso_row',
      why: 'The chest pad holds you, so the lower back does nothing.',
    },
    {
      feel: 'I feel it in my arms, not my back',
      fix: 'Think of the hands as hooks and pull with the elbows. Finish each rep by squeezing the shoulder blades together for a second.',
    },
  ],
  deadlift: [{ ...HINGE[0], swap: 'trap_bar|trap_bar_deadlift', why: 'You stand inside the bar, so the weight stays in line with the body instead of in front of it.' }, HINGE[1]],
  hip_hinge: HINGE,
  back_extension: [
    {
      feel: 'It pinches in my lower back at the top',
      fix: 'Stop when the body is one straight line; do not lean back past it. Squeeze the buttocks to come up.',
      swap: 'bodyweight|superman',
      why: 'On the floor the movement is small and you control all of it.',
    },
  ],
  biceps_curl: [
    {
      feel: 'I swing, or my elbows drift forward',
      fix: 'Pin the elbows to your sides, stand with your back against a wall if you need to, and lower for three seconds.',
      swap: 'preacher_curl_machine|curl_machine',
      why: 'The pad holds the upper arms still.',
    },
    {
      feel: 'It hurts my wrists or forearms',
      fix: 'A straight bar twists the wrists. Keep the wrist in line with the forearm and use an angled bar or dumbbells.',
      swap: 'dumbbells|hammer_curls',
      why: 'Palms facing each other is the easiest grip on the wrist and elbow.',
    },
  ],
  triceps_extension: [
    {
      feel: 'It hurts my elbows',
      fix: 'Keep the elbows still and close to the body, and do not snap them straight at the end. Do one light set first.',
      swap: 'triceps_machine|machine_triceps_extension',
      why: 'The machine fixes the path, so the elbow is not twisted.',
    },
    {
      feel: 'I feel it in my shoulders',
      fix: 'The upper arm is moving. Lock it against your side and move only the forearm.',
    },
  ],
  squat: [
    {
      feel: 'My knees fall inwards',
      fix: 'Push the knees out over the little toes on the way down and on the way up. A slightly wider stance with the toes turned out helps.',
      swap: 'leg_press|shoulder_width',
      why: 'Seated, you can watch your knees and fix their path with no balance to think about.',
    },
    {
      feel: 'My heels lift',
      fix: 'Keep your weight over the middle of the foot. Open the stance a little, or stand with the heels on thin plates until the ankles loosen.',
      swap: 'kettlebells|goblet_squat',
      why: 'A weight held at the chest lets you sit back without tipping.',
    },
    {
      feel: 'I feel it in my lower back',
      fix: 'Tighten the stomach before each rep and keep the chest up. Go only as deep as you can keep the back flat.',
      swap: 'leg_press|shoulder_width',
      why: 'The pad supports the back.',
    },
  ],
  lunge: [
    {
      feel: 'I lose my balance',
      fix: 'Step as if on railway tracks, not a tightrope: feet hip-width apart. Look at a point ahead of you.',
      swap: 'dumbbells|split_squat_with_dumbbells',
      why: 'The feet stay where they are, so there is no step to land.',
    },
    {
      feel: 'My front knee hurts',
      fix: 'Take a longer step so the front shin stays close to upright, and push through the heel.',
      swap: 'leg_press|shoulder_width',
      why: 'Both legs share the load and the back is supported.',
    },
  ],
  leg_extension: [
    {
      feel: 'It hurts under my kneecap',
      fix: 'Set the back rest so the knee is level with the machine’s pivot. Use a lighter weight and do not kick: two seconds up, three down.',
      swap: 'leg_press|shoulder_width',
      why: 'Pushing with the whole foot spreads the load across the hip and knee.',
    },
  ],
  leg_curl: [
    {
      feel: 'I get a cramp in the back of my leg',
      fix: 'Relax the feet instead of pointing the toes hard, take weight off, and use a shorter movement for a few reps.',
      swap: 'seated_leg_curl|both_legs',
      why: 'Seated, the muscle starts longer and cramps less.',
    },
  ],
  hip_thrust: [
    {
      feel: 'I feel it in my lower back',
      fix: 'Tuck the chin, keep the ribs down, and stop when hips, knees and shoulders are level. Do not arch higher.',
      swap: 'bodyweight|butt_lift_bridge',
      why: 'On the floor the movement is shorter and the back cannot over-arch.',
    },
  ],
  calf_raise: [
    {
      feel: 'It cramps, or pulls at my heel',
      fix: 'Go slowly through the whole movement: two seconds up, a pause, three seconds down. Bouncing strains the tendon.',
      swap: 'leg_press|calf_press',
      why: 'Seated in the leg press there is no weight on your shoulders or spine.',
    },
  ],
  crunch: ABS,
  leg_raise: [ABS[1], ABS[0]],
  twist: [ABS[0]],
  plank: [
    {
      feel: 'My lower back sags or aches',
      fix: 'Squeeze the buttocks and tuck the hips under. End the set when the hips drop: short clean holds beat long sagging ones.',
      swap: 'bodyweight|dead_bug',
      why: 'On your back the floor supports the spine while the same muscles work.',
    },
  ],
};

/** Movements where the hands hold the whole load, so the grip can tire before the muscle does. */
const GRIP = new Set(['pull_up', 'row', 'deadlift', 'hip_hinge', 'shrug']);
const ADJUSTABLE: GearId[] = ['machine', 'cable', 'smith'];

const NO_FEEL: Trouble = {
  feel: 'I cannot feel the muscle working',
  fix: 'Use about two thirds of the weight, take three seconds to lower it, and pause for a second where the muscle is shortest. Between sets, put a hand on the muscle to learn where it is.',
};
const NO_FIT: Trouble = {
  feel: 'The machine does not fit me',
  fix: 'Change one thing at a time. First the seat height, so the handles or pads line up with the joint that moves; then the back rest or the starting position. The Set up steps on this page say where each belongs. If it cannot be made to fit, use another way to do the movement from the list on this page.',
};
const GRIP_FAILS: Trouble = {
  feel: 'My grip gives out first',
  fix: 'Use chalk or lifting straps on the heavy sets, and hold the last rep of each set for a few seconds to train the grip.',
};
const BREATH: Trouble = {
  feel: 'I get out of breath or dizzy',
  fix: 'Breathe out as you push or pull and in as you return; never hold your breath for a whole set. Rest longer between sets. If the dizziness has not passed after a minute or two, stop for the day.',
};

/**
 * What to show for one exercise: its movement's own entries, then the general ones that apply.
 * A swap that names the exercise itself is dropped, and so is one that is not in the library.
 */
export function troublesFor(way: Way | undefined): (Trouble & { to?: Way })[] {
  if (!way) return [];
  const list = [...(BY_GROUP[way.groupId ?? ''] ?? []), NO_FEEL];
  if (ADJUSTABLE.includes(way.gear)) list.push(NO_FIT);
  if (GRIP.has(way.groupId ?? '')) list.push(GRIP_FAILS);
  list.push(BREATH);
  return list.map((t) => {
    const [station, exercise] = (t.swap ?? '').split('|');
    const to = t.swap ? wayOf(station, exercise) : undefined;
    return to && to.key !== way.key ? { ...t, to } : { feel: t.feel, fix: t.fix };
  });
}
