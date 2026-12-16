/**
 * Movement patterns for the 3D form figure, and the machine built around each one.
 *
 * Angles are in degrees.
 *  - lean:      torso pitch from the hips. Positive = forwards, negative = reclined. 90 = lying face down, -90 = face up.
 *  - spine:     extra forward curl of the chest over the abdomen (negative = chest lifted).
 *  - headPitch: positive = looking down.
 *  - sh.raise:  how far the upper arm is lifted from hanging. 0 = by the side, 90 = horizontal, 170 = overhead.
 *               Negative swings the elbow behind the body.
 *  - sh.plane:  where it is lifted. 0 = straight in front, 90 = out to the side.
 *  - sh.rot:    which way the forearm folds. 0 = in the plane the arm was raised in (curl, pulldown, overhead press),
 *               90 = square to it (forearms forward with the elbows out, as in a chest press or fly).
 *  - el:        elbow bend. 0 = straight.
 *  - hip:       thigh lifted from standing. 0 = standing, 90 = seated. Negative = thigh behind the body.
 *  - hipAbd:    plane of that lift. 0 = knees straight ahead, 35 = knees apart. Standing, it turns the toes out.
 *  - spread:    stance width. Swings each whole leg out from the hip.
 *  - knee:      knee bend. 0 = straight.
 *  - ankle:     positive = toes pointed (calf raise), negative = toes pulled up.
 *  - rootY / rootZ: pelvis offset in metres from standing height above the origin.
 */
import type { Handle, Width } from './variation-types';

export type Vec3 = [number, number, number];

export type Pose = {
  lean: number;
  spine: number;
  headPitch: number;
  sh: { raise: number; plane: number; rot: number };
  el: number;
  hip: number;
  hipAbd: number;
  spread: number;
  knee: number;
  ankle: number;
  rootY: number;
  rootZ: number;
};

type PoseInput = Partial<Omit<Pose, 'sh'>> & { sh?: Partial<Pose['sh']> };

export type Keyframe = { t: number; pose: Pose; label?: string };

/** Points on the figure that equipment can attach to. Names without L/R are the midpoint of both sides. */
export type BodyAnchor =
  | 'handL' | 'handR' | 'hands' | 'elbowL' | 'elbowR' | 'elbows' | 'forearmL' | 'forearmR'
  | 'upperArmL' | 'upperArmR' | 'upperArms' | 'shoulderL' | 'shoulderR' | 'shoulders' | 'chest' | 'back' | 'hips'
  | 'kneeL' | 'kneeR' | 'knees' | 'kneeOutL' | 'kneeOutR' | 'kneeInL' | 'kneeInR'
  | 'ankleL' | 'ankleR' | 'ankles' | 'shinFront' | 'calfBack' | 'footL' | 'footR' | 'feet' | 'toes'
  /** Where the cable meets the handle. */
  | 'grip';

export type Anchor = BodyAnchor | Vec3;
export type LimbFrame = 'torso' | 'chest' | 'upperArm' | 'forearm' | 'thigh' | 'shin' | 'foot';

/** Holds one point of the body still: feet on the floor, hands on a fixed bar. */
export type Plant = { anchor: BodyAnchor; y?: number; z?: number };

export type Prop =
  // Fixed parts of the machine
  | { kind: 'box'; size: Vec3; pos: Vec3; rot?: Vec3; color?: string }
  | { kind: 'pad'; size: Vec3; pos: Vec3; rot?: Vec3 }
  | { kind: 'cylinder'; radius: number; length: number; pos: Vec3; rot?: Vec3; color?: string }
  | { kind: 'tube'; from: Vec3; to: Vec3; radius?: number; color?: string }
  | { kind: 'pulley'; pos: Vec3; axis?: 'x' | 'z'; radius?: number }
  /** Weight stack. Its top plates rise as `drive` moves away from where it starts the rep. */
  | { kind: 'stack'; pos: Vec3; drive: BodyAnchor; ratio?: number; height?: number }
  // Parts that move with the figure
  /** A cable or lever arm stretched between two points. */
  | { kind: 'link'; from: Anchor; to: Anchor; fromOffset?: Vec3; toOffset?: Vec3; radius?: number; color?: string }
  /** The bar or handle in the hands. `toward` is the pulley its cable runs to. */
  | { kind: 'grip'; toward?: Vec3; fallback: Handle }
  /** A pad, roller, plate or bar carried by a point on the body. `align` turns it with that limb. */
  | { kind: 'follow'; at: BodyAnchor; shape: 'pad' | 'roller' | 'plate' | 'bar' | 'barbell'; size: Vec3; offset?: Vec3; rot?: Vec3; align?: LimbFrame; color?: string };

export type Motion = {
  id: MotionId;
  name: string;
  /** Seconds for one full repetition. */
  duration: number;
  keyframes: Keyframe[];
  props: Prop[];
  /** Starting camera angle. 0 = facing the figure, 90 = from its side. */
  cameraYaw: number;
  view?: { targetY?: number; dist?: number; pitch?: number };
  /** Which limbs do the work. Decides what rests in one-sided variations. */
  works: 'arms' | 'legs' | 'trunk';
  plant?: Plant;
  /** How the hands close on what they hold when the variation does not say. Knuckles up on a bar unless set. */
  hold?: 'over' | 'under' | 'neutral';
  /** Degrees added to sh.plane for each grip width. */
  gripPlane?: Record<Width, number>;
  /** Short technique notes shown next to the player, keyed to the phase of the rep. */
  phaseCues: { from: number; to: number; text: string }[];
};

export type MotionId =
  | 'none'
  | 'vertical_pull'
  | 'horizontal_pull'
  | 'horizontal_push'
  | 'incline_push'
  | 'vertical_push'
  | 'fly'
  | 'standing_fly'
  | 'reverse_fly'
  | 'lateral_raise'
  | 'leg_press'
  | 'squat'
  | 'hack_squat'
  | 'knee_extension'
  | 'knee_flexion_seated'
  | 'knee_flexion_lying'
  | 'hip_abduction'
  | 'hip_adduction'
  | 'calf_raise'
  | 'seated_calf_raise'
  | 'curl'
  | 'triceps_pushdown'
  | 'crunch'
  | 'hip_hinge'
  | 'straight_arm_pulldown'
  | 'lying_press'
  | 'bent_over_row'
  | 'dip'
  | 'pullup'
  | 'upright_row'
  | 'dumbbell_lateral_raise'
  | 'dumbbell_lateral_raise_standing';

export const BASE_POSE: Pose = {
  lean: 0,
  spine: 0,
  headPitch: 0,
  sh: { raise: 8, plane: 60, rot: 0 },
  el: 8,
  hip: 0,
  hipAbd: 4,
  spread: 0,
  knee: 0,
  ankle: 0,
  rootY: 0,
  rootZ: 0,
};

export const pose = (...parts: PoseInput[]): Pose => {
  const out: Pose = { ...BASE_POSE, sh: { ...BASE_POSE.sh } };
  for (const p of parts) Object.assign(out, p, { sh: { ...out.sh, ...(p.sh ?? {}) } });
  return out;
};

/** Lift, hold the contracted position briefly, then lower more slowly than the lift. */
const cycle = (start: PoseInput, end: PoseInput, labels: [string, string] = ['Start', 'Contract']): Keyframe[] => [
  { t: 0, pose: pose(start), label: labels[0] },
  { t: 0.4, pose: pose(end), label: labels[1] },
  { t: 0.55, pose: pose(end), label: labels[1] },
  { t: 1, pose: pose(start), label: labels[0] },
];

const PELVIS_Y = 0.95;
const SEAT_Y = -0.44;
/** Seated with the thighs level and the shins vertical. */
const SEATED: PoseInput = { hip: 90, knee: 90, rootY: SEAT_Y };
const HANDS_ON_GRIPS: PoseInput = { sh: { raise: 18, plane: 40, rot: 0 }, el: 30 };
/** Standing with soft knees and the feet flat. */
const STAND: PoseInput = { hip: 8, hipAbd: 8, knee: 12, ankle: -4 };
const FLOOR: Plant = { anchor: 'ankles', y: 0.09, z: 0 };

const FRAME = '#4d545e';
const STEEL = '#c3c9d2';
const CABLE = '#dfe3ea';

/** A point given in the torso's own frame, turned into world space for a pose. */
function torsoPoint(p: PoseInput, [x, y, z]: Vec3): Vec3 {
  const t = ((p.lean ?? 0) * Math.PI) / 180;
  return [x, PELVIS_Y + (p.rootY ?? 0) + y * Math.cos(t) - z * Math.sin(t), (p.rootZ ?? 0) + y * Math.sin(t) + z * Math.cos(t)];
}

const tube = (from: Vec3, to: Vec3, radius = 0.032, color = FRAME): Prop => ({ kind: 'tube', from, to, radius, color });
const pair = (f: (x: number) => Prop): Prop[] => [f(-1), f(1)];
const base = (z: number, depth: number, width = 0.6): Prop => ({ kind: 'box', size: [width, 0.04, depth], pos: [0, 0.02, z], color: FRAME });

const seat = (p: PoseInput = SEATED, depth = 0.44): Prop[] => {
  const y = PELVIS_Y + (p.rootY ?? 0);
  const z = p.rootZ ?? 0;
  return [{ kind: 'pad', size: [0.44, 0.08, depth], pos: [0, y - 0.125, z + 0.12] }, tube([0, 0.04, z + 0.1], [0, y - 0.17, z + 0.1], 0.04)];
};

const backrest = (p: PoseInput, length = 0.6): Prop[] => [
  { kind: 'pad', size: [0.42, length, 0.07], pos: torsoPoint(p, [0, 0.3, -0.165]), rot: [p.lean ?? 0, 0, 0] },
  tube([0, 0.04, (p.rootZ ?? 0) - 0.12], torsoPoint(p, [0, 0.3, -0.21]), 0.035),
];

/** Cable station: tower with a weight stack, a boom and a pulley, and the handle on its cable. */
const cableTower = (stackZ: number, pulley: Vec3, fallback: Handle, height = 2.3): Prop[] => [
  { kind: 'stack', pos: [0, 0, stackZ], drive: 'grip', height },
  tube([0, height, stackZ], [0, height, pulley[2]], 0.035),
  { kind: 'pulley', pos: [0, height - 0.08, stackZ] },
  { kind: 'pulley', pos: pulley },
  { kind: 'link', from: pulley, to: 'grip', radius: 0.006, color: CABLE },
  { kind: 'grip', toward: pulley, fallback },
];

/** Two swinging lever arms hung from pivots, one per hand, with the frame that carries them. */
const leverArms = (pivot: Vec3, rearZ: number): Prop[] => [
  ...pair((s) => ({ kind: 'link', from: [s * pivot[0], pivot[1], pivot[2]], to: s < 0 ? 'handL' : 'handR', radius: 0.022, color: FRAME })),
  ...pair((s) => tube([s * pivot[0], 0.04, rearZ], [s * pivot[0], pivot[1], pivot[2]])),
  tube([-pivot[0], pivot[1], pivot[2]], [pivot[0], pivot[1], pivot[2]]),
  { kind: 'grip', fallback: 'machine_handles' },
];

const kneeAxisLinks = (anchor: BodyAnchor, y: number, z: number): Prop[] =>
  pair((s) => ({ kind: 'link', from: [s * 0.22, y, z], to: anchor, toOffset: [s * 0.22, 0, 0], radius: 0.02, color: FRAME }));

const smithRails = (z: number): Prop[] => [
  ...pair((s) => tube([s * 1.02, 0.04, z], [s * 1.02, 2.2, z], 0.028, STEEL)),
  tube([-1.02, 2.2, z], [1.02, 2.2, z]),
  ...pair((s) => ({ kind: 'box', size: [0.14, 0.04, 0.9], pos: [s * 1.02, 0.02, z], color: FRAME }) as Prop),
];

const vpS: PoseInput = { ...SEATED, lean: -8, headPitch: -14, sh: { raise: 150, plane: 68, rot: 0 }, el: 14 };
const pressS: PoseInput = { ...SEATED, lean: -10 };
const inclineS: PoseInput = { ...SEATED, lean: -32 };
const ohpS: PoseInput = { ...SEATED, lean: -6 };
/** Sitting on a bench with its back set upright. */
const benchS: PoseInput = { ...SEATED, lean: -4 };
const rowBase: PoseInput = { hip: 78, knee: 28, ankle: -8, rootY: -0.5 };
const legPressBase: PoseInput = { lean: -32, rootY: -0.5, rootZ: -0.2, headPitch: 18, hipAbd: 10, sh: { raise: 28, plane: 30, rot: 0 }, el: 40 };
const legSeat: PoseInput = { ...SEATED, ...HANDS_ON_GRIPS, lean: -12 };
const proneBase: PoseInput = { lean: 90, rootY: -0.33, hip: -90, hipAbd: -6, ankle: 10, headPitch: -18, sh: { raise: 105, plane: 28, rot: 0 }, el: 75 };
const benchBase: PoseInput = { lean: -90, rootY: -0.33, hip: 75, hipAbd: 14, knee: 82, ankle: -7 };
const kneeling: PoseInput = { hip: 6, hipAbd: 4, knee: 95, ankle: 20 };

export const MOTIONS: Record<MotionId, Motion> = {
  none: {
    id: 'none',
    name: 'Cardio',
    duration: 2,
    keyframes: cycle({}, {}),
    props: [],
    cameraYaw: 60,
    works: 'legs',
    phaseCues: [{ from: 0, to: 1, text: 'Relaxed shoulders, natural arm swing, eyes forward.' }],
  },
  vertical_pull: {
    id: 'vertical_pull',
    name: 'Lat pulldown',
    duration: 3.6,
    keyframes: cycle(vpS, { ...SEATED, lean: -14, spine: -4, headPitch: -6, sh: { raise: 24, plane: 66, rot: 15 }, el: 112 }, ['Stretch', 'Bar to chest']),
    props: [
      ...seat(),
      { kind: 'pad', size: [0.5, 0.1, 0.16], pos: [0, 0.66, 0.3] },
      tube([0, 0.36, 0.1], [0, 0.61, 0.3], 0.03),
      // You sit facing the tower, as on the real machine.
      ...cableTower(0.98, [0, 2.2, 0.14], 'wide_bar'),
      base(0.42, 1.45),
    ],
    cameraYaw: 140,
    view: { targetY: 1.15, dist: 4.2 },
    works: 'arms',
    gripPlane: { close: -48, shoulder: -24, wide: 0 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Arms long, shoulders relaxed up. Chest tall, slight lean back.' },
      { from: 0.12, to: 0.4, text: 'Depress the shoulder blades first, then drive the elbows down and back.' },
      { from: 0.4, to: 0.55, text: 'Bar touches the upper chest. Squeeze for one second.' },
      { from: 0.55, to: 1, text: 'Control the bar up over 2 to 3 seconds. Torso angle stays fixed.' },
    ],
  },
  horizontal_pull: {
    id: 'horizontal_pull',
    name: 'Seated row',
    duration: 3.4,
    keyframes: cycle(
      { ...rowBase, lean: 12, headPitch: -8, sh: { raise: 76, plane: -13, rot: 0 }, el: 8 },
      { ...rowBase, lean: -5, spine: -5, sh: { raise: -22, plane: -14, rot: 25 }, el: 115 },
      ['Stretch', 'Squeeze']
    ),
    props: [
      { kind: 'pad', size: [0.34, 0.08, 0.95], pos: [0, 0.325, 0.16] },
      ...pair((s) => tube([s * 0.12, 0.04, -0.2], [s * 0.12, 0.28, -0.2])),
      ...pair((s) => tube([s * 0.12, 0.04, 0.5], [s * 0.12, 0.28, 0.5])),
      { kind: 'follow', at: 'feet', shape: 'plate', size: [0.52, 0.03, 0.3], align: 'foot', offset: [0, -0.02, 0.02] },
      tube([0, 0.06, 0.5], [0, 0.06, 1.55], 0.04),
      ...cableTower(1.6, [0, 0.62, 1.36], 'v_bar', 1.35),
    ],
    cameraYaw: 80,
    view: { targetY: 0.75 },
    works: 'arms',
    gripPlane: { close: 0, shoulder: 6, wide: 14 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Arms extended, slight lat stretch, back still flat.' },
      { from: 0.12, to: 0.4, text: 'Elbows drive straight back, torso stays upright.' },
      { from: 0.4, to: 0.55, text: 'Handle at the lower ribs. Pinch the shoulder blades.' },
      { from: 0.55, to: 1, text: 'Let the arms extend slowly. No rounding of the lower back.' },
    ],
  },
  horizontal_push: {
    id: 'horizontal_push',
    name: 'Chest press',
    duration: 3.2,
    keyframes: cycle({ ...pressS, sh: { raise: 70, plane: 95, rot: 90 }, el: 102 }, { ...pressS, sh: { raise: 84, plane: 20, rot: 90 }, el: 10 }, ['Loaded', 'Pressed']),
    props: [...seat(), ...backrest(pressS), ...leverArms([0.36, 1.72, -0.2], -0.5), { kind: 'stack', pos: [0, 0, -0.85], drive: 'hands', ratio: 0.9 }, base(-0.3, 1.3)],
    cameraYaw: 50,
    works: 'arms',
    gripPlane: { close: -22, shoulder: -8, wide: 0 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Handles at mid-chest. Shoulder blades pinned to the pad.' },
      { from: 0.12, to: 0.4, text: 'Press forward, elbows at about 45 degrees from the torso.' },
      { from: 0.4, to: 0.55, text: 'Arms nearly straight. Do not shrug the shoulders forward.' },
      { from: 0.55, to: 1, text: 'Return slowly until the hands are level with the chest.' },
    ],
  },
  incline_push: {
    id: 'incline_push',
    name: 'Incline press',
    duration: 3.2,
    keyframes: cycle({ ...inclineS, sh: { raise: 98, plane: 92, rot: 90 }, el: 102 }, { ...inclineS, sh: { raise: 120, plane: 20, rot: 90 }, el: 10 }, ['Stretch', 'Pressed']),
    props: [...seat(), ...backrest(inclineS, 0.66), ...leverArms([0.36, 1.95, -0.62], -0.8), { kind: 'stack', pos: [0, 0, -1.1], drive: 'hands', ratio: 0.9 }, base(-0.45, 1.6)],
    cameraYaw: 55,
    works: 'arms',
    gripPlane: { close: -22, shoulder: -8, wide: 0 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Handles start just below the collarbones.' },
      { from: 0.12, to: 0.4, text: 'Press up and slightly forward, elbows under the wrists.' },
      { from: 0.4, to: 0.55, text: 'Full extension without locking hard.' },
      { from: 0.55, to: 1, text: 'Lower for a count of three into a comfortable stretch.' },
    ],
  },
  vertical_push: {
    id: 'vertical_push',
    name: 'Shoulder press',
    duration: 3.2,
    keyframes: cycle({ ...ohpS, sh: { raise: 76, plane: 80, rot: 0 }, el: 108 }, { ...ohpS, sh: { raise: 164, plane: 74, rot: 0 }, el: 10 }, ['Ears', 'Lockout']),
    props: [...seat(), ...backrest(ohpS), ...leverArms([0.34, 1.3, -0.5], -0.6), { kind: 'stack', pos: [0, 0, -0.9], drive: 'hands', ratio: 0.9 }, base(-0.35, 1.3)],
    cameraYaw: 25,
    view: { targetY: 1.05 },
    works: 'arms',
    gripPlane: { close: -45, shoulder: -18, wide: 0 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Handles level with the ears, forearms vertical.' },
      { from: 0.12, to: 0.4, text: 'Press straight up. Ribs down, no arching.' },
      { from: 0.4, to: 0.55, text: 'Arms nearly straight overhead.' },
      { from: 0.55, to: 1, text: 'Lower slowly to just above shoulder height.' },
    ],
  },
  fly: {
    id: 'fly',
    name: 'Chest fly',
    duration: 3.4,
    keyframes: cycle({ ...ohpS, sh: { raise: 84, plane: 92, rot: 90 }, el: 30 }, { ...ohpS, sh: { raise: 84, plane: 12, rot: 90 }, el: 30 }, ['Stretch', 'Squeeze']),
    props: [
      ...seat(),
      ...backrest(ohpS),
      ...pair((s) => ({ kind: 'link', from: [s * 0.3, 1.9, 0.02], to: s < 0 ? 'handL' : 'handR', radius: 0.022, color: FRAME })),
      tube([-0.3, 1.9, 0.02], [0.3, 1.9, 0.02]),
      tube([0, 0.04, -0.5], [0, 1.9, -0.5]),
      tube([0, 1.9, -0.5], [0, 1.9, 0.02]),
      { kind: 'grip', fallback: 'machine_handles' },
      { kind: 'stack', pos: [0, 0, -0.85], drive: 'handR', ratio: 0.7 },
      base(-0.3, 1.3),
    ],
    cameraYaw: 20,
    works: 'arms',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Arms open wide, soft bend in the elbows, chest stretched.' },
      { from: 0.12, to: 0.4, text: 'Sweep the arms together in a wide arc. Lead with the elbows.' },
      { from: 0.4, to: 0.55, text: 'Hands meet in front of the chest. Squeeze.' },
      { from: 0.55, to: 1, text: 'Open slowly. Stop before the arms pass behind the body.' },
    ],
  },
  standing_fly: {
    id: 'standing_fly',
    name: 'Standing cable fly',
    duration: 3.4,
    keyframes: cycle({ ...STAND, lean: 14, sh: { raise: 100, plane: 88, rot: 90 }, el: 24 }, { ...STAND, lean: 14, sh: { raise: 52, plane: 6, rot: 90 }, el: 24 }, ['Stretch', 'Squeeze']),
    props: [
      ...pair((s) => ({ kind: 'stack', pos: [s * 1.15, 0, -0.1], drive: s < 0 ? 'handL' : 'handR', ratio: 0.8, height: 2.3 }) as Prop),
      tube([-1.15, 2.3, -0.1], [1.15, 2.3, -0.1]),
      ...pair((s) => ({ kind: 'pulley', pos: [s * 1.02, 2.1, -0.1], axis: 'z' }) as Prop),
      ...pair((s) => ({ kind: 'link', from: [s * 1.02, 2.1, -0.1], to: s < 0 ? 'handL' : 'handR', radius: 0.006, color: CABLE }) as Prop),
      { kind: 'grip', fallback: 'machine_handles' },
    ],
    cameraYaw: 20,
    view: { targetY: 1.1, dist: 4.6 },
    works: 'arms',
    hold: 'neutral',
    plant: FLOOR,
    phaseCues: [
      { from: 0, to: 0.12, text: 'Slight forward lean, arms open and high, elbows soft.' },
      { from: 0.12, to: 0.4, text: 'Sweep down and together with a fixed elbow angle.' },
      { from: 0.4, to: 0.55, text: 'Hands meet in front of the lower chest.' },
      { from: 0.55, to: 1, text: 'Return slowly until the chest is stretched.' },
    ],
  },
  reverse_fly: {
    id: 'reverse_fly',
    name: 'Reverse fly',
    duration: 3.2,
    keyframes: cycle({ ...SEATED, lean: 6, sh: { raise: 84, plane: 8, rot: 90 }, el: 16 }, { ...SEATED, lean: 6, sh: { raise: 84, plane: 100, rot: 90 }, el: 16 }, ['Reach', 'Spread']),
    props: [
      ...seat(),
      { kind: 'pad', size: [0.34, 0.42, 0.07], pos: torsoPoint({ ...SEATED, lean: 6 }, [0, 0.34, 0.17]), rot: [6, 0, 0] },
      ...pair((s) => ({ kind: 'link', from: [s * 0.3, 1.9, 0.22], to: s < 0 ? 'handL' : 'handR', radius: 0.022, color: FRAME })),
      tube([-0.3, 1.9, 0.22], [0.3, 1.9, 0.22]),
      tube([0, 0.04, 0.5], [0, 1.9, 0.5]),
      tube([0, 1.9, 0.5], [0, 1.9, 0.22]),
      tube([0, 0.5, 0.5], torsoPoint({ ...SEATED, lean: 6 }, [0, 0.34, 0.21])),
      { kind: 'grip', fallback: 'machine_handles' },
      { kind: 'stack', pos: [0, 0, 0.85], drive: 'handR', ratio: 0.7 },
      base(0.35, 1.3),
    ],
    cameraYaw: 150,
    works: 'arms',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Chest on the pad, arms reaching forward, elbows soft.' },
      { from: 0.12, to: 0.4, text: 'Sweep the arms out wide. Reach, do not shrug.' },
      { from: 0.4, to: 0.55, text: 'Arms in line with the shoulders. Pause.' },
      { from: 0.55, to: 1, text: 'Return slowly; keep the weights off the stack.' },
    ],
  },
  lateral_raise: {
    id: 'lateral_raise',
    name: 'Lateral raise',
    duration: 3,
    keyframes: cycle({ ...ohpS, sh: { raise: 14, plane: 86, rot: 90 }, el: 90 }, { ...ohpS, sh: { raise: 84, plane: 86, rot: 90 }, el: 90 }, ['Bottom', 'Shoulder height']),
    props: [
      ...seat(),
      ...backrest(ohpS),
      ...pair((s) => ({ kind: 'follow', at: s < 0 ? 'upperArmL' : 'upperArmR', shape: 'pad', size: [0.06, 0.17, 0.15], offset: [s * 0.075, 0, 0] }) as Prop),
      ...pair((s) => ({ kind: 'link', from: [s * 0.2, 1.24, -0.2], to: s < 0 ? 'upperArmL' : 'upperArmR', toOffset: [s * 0.1, 0, -0.05], radius: 0.02, color: FRAME }) as Prop),
      ...pair((s) => tube([s * 0.2, 0.04, -0.45], [s * 0.2, 1.24, -0.2])),
      { kind: 'stack', pos: [0, 0, -0.85], drive: 'upperArmR', ratio: 1.6 },
      base(-0.3, 1.3),
    ],
    cameraYaw: 15,
    works: 'arms',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Upper arms against the pads, elbows bent.' },
      { from: 0.12, to: 0.4, text: 'Raise the elbows out to the side, pouring the jug.' },
      { from: 0.4, to: 0.55, text: 'Stop at shoulder height. No shrug.' },
      { from: 0.55, to: 1, text: 'Lower for a slow count of three.' },
    ],
  },
  leg_press: {
    id: 'leg_press',
    name: 'Leg press',
    duration: 3.6,
    keyframes: cycle({ ...legPressBase, hip: 150, knee: 110, ankle: -32 }, { ...legPressBase, hip: 105, knee: 12, ankle: 21 }, ['Bottom', 'Pressed']),
    props: [
      { kind: 'pad', size: [0.46, 0.08, 0.42], pos: [0, 0.325, -0.1] },
      ...backrest(legPressBase, 0.7),
      { kind: 'follow', at: 'feet', shape: 'plate', size: [0.64, 0.035, 0.5], align: 'foot', offset: [0, -0.02, 0.03], color: STEEL },
      ...pair((s) => tube([s * 0.38, 0.1, 0], [s * 0.38, 0.36, 1.35], 0.03, STEEL)),
      ...pair((s) => ({ kind: 'link', from: 'feet', fromOffset: [s * 0.3, -0.03, 0.03], to: 'feet', toOffset: [s * 0.38, -0.2, 0.05], radius: 0.022, color: FRAME }) as Prop),
      tube([-0.38, 0.36, 1.35], [0.38, 0.36, 1.35]),
      ...pair((s) => tube([s * 0.38, 0.04, 1.35], [s * 0.38, 0.36, 1.35])),
      { kind: 'stack', pos: [0.95, 0, 0.4], drive: 'feet', ratio: 0.8 },
      base(0.5, 2.0, 0.9),
    ],
    cameraYaw: 80,
    view: { targetY: 0.7, dist: 4.4 },
    works: 'legs',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Knees at about 90 degrees. Lower back and hips flat on the pad.' },
      { from: 0.12, to: 0.4, text: 'Push through the whole foot. Knees track over the toes.' },
      { from: 0.4, to: 0.55, text: 'Legs nearly straight. Do not lock out the knees.' },
      { from: 0.55, to: 1, text: 'Lower slowly. Stop before the tailbone lifts.' },
    ],
  },
  squat: {
    id: 'squat',
    name: 'Squat',
    duration: 3.6,
    keyframes: cycle(
      { lean: 4, hip: 2, hipAbd: 12, spread: 7, knee: 3, ankle: -1, sh: { raise: 62, plane: 84, rot: 0 }, el: 132 },
      { lean: 30, hip: 96, hipAbd: 12, spread: 7, knee: 104, ankle: -8, sh: { raise: 62, plane: 84, rot: 0 }, el: 132 },
      ['Top', 'Bottom']
    ),
    props: [{ kind: 'follow', at: 'shoulders', shape: 'barbell', size: [1.9, 0.014, 0], align: 'chest', offset: [0, 0.0, -0.1] }, ...smithRails(-0.06)],
    cameraYaw: 65,
    view: { dist: 4.6 },
    works: 'legs',
    plant: { anchor: 'ankles', y: 0.09, z: 0.05 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Stand tall, brace the core, feet shoulder width.' },
      { from: 0.12, to: 0.4, text: 'Sit down and back. Knees out over the toes, chest up.' },
      { from: 0.4, to: 0.55, text: 'Thighs at or below parallel. Whole foot stays down.' },
      { from: 0.55, to: 1, text: 'Drive up through mid-foot. No bouncing.' },
    ],
  },
  hack_squat: {
    id: 'hack_squat',
    name: 'Hack squat',
    duration: 3.6,
    keyframes: cycle(
      { lean: -35, hip: 56, hipAbd: 8, knee: 3, ankle: 18, sh: { raise: 55, plane: 70, rot: 0 }, el: 140 },
      { lean: -35, hip: 130, hipAbd: 8, knee: 113, ankle: -18, sh: { raise: 55, plane: 70, rot: 0 }, el: 140 },
      ['Top', 'Bottom']
    ),
    props: [
      { kind: 'follow', at: 'back', shape: 'pad', size: [0.44, 0.72, 0.07], align: 'torso', offset: [0, -0.14, -0.05] },
      { kind: 'follow', at: 'shoulders', shape: 'pad', size: [0.52, 0.1, 0.17], align: 'torso', offset: [0, 0.07, 0] },
      ...pair((s) => tube([s * 0.3, 0.06, 0.05], [s * 0.3, 1.41, -0.9], 0.03, STEEL)),
      ...pair((s) => tube([s * 0.3, 0.04, -0.9], [s * 0.3, 1.41, -0.9])),
      { kind: 'follow', at: 'feet', shape: 'plate', size: [0.72, 0.04, 0.46], align: 'foot', offset: [0, -0.025, 0.03], color: STEEL },
      ...pair((s) => tube([s * 0.3, 0.04, 0.75], [s * 0.3, 0.2, 0.72])),
      base(-0.1, 1.9, 0.8),
    ],
    cameraYaw: 80,
    view: { dist: 4.4 },
    works: 'legs',
    hold: 'neutral',
    plant: { anchor: 'ankles', y: 0.3, z: 0.55 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Shoulders under the pads, back flat on the sled, feet shoulder width.' },
      { from: 0.12, to: 0.4, text: 'Lower under control. Knees track over the toes.' },
      { from: 0.4, to: 0.55, text: 'Thighs at or below parallel with the heels down.' },
      { from: 0.55, to: 1, text: 'Drive the platform away. Stop just short of locking the knees.' },
    ],
  },
  knee_extension: {
    id: 'knee_extension',
    name: 'Leg extension',
    duration: 3.2,
    keyframes: cycle({ ...legSeat, knee: 96 }, { ...legSeat, knee: 8 }, ['Bent', 'Straight']),
    props: [
      ...seat(),
      ...backrest(legSeat),
      { kind: 'follow', at: 'shinFront', shape: 'roller', size: [0.36, 0.05, 0] },
      ...kneeAxisLinks('shinFront', 0.5, 0.42),
      { kind: 'stack', pos: [0.75, 0, -0.1], drive: 'shinFront', ratio: 0.8 },
      base(0, 1.0, 0.9),
    ],
    cameraYaw: 75,
    view: { targetY: 0.75 },
    works: 'legs',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Knees lined up with the pivot, shin pad above the ankles.' },
      { from: 0.12, to: 0.4, text: 'Extend until the legs are straight. Hips stay down.' },
      { from: 0.4, to: 0.55, text: 'Squeeze the quads for one second.' },
      { from: 0.55, to: 1, text: 'Lower for three seconds. Do not let the stack touch.' },
    ],
  },
  knee_flexion_seated: {
    id: 'knee_flexion_seated',
    name: 'Seated leg curl',
    duration: 3.2,
    keyframes: cycle({ ...legSeat, knee: 14 }, { ...legSeat, knee: 106 }, ['Straight', 'Curled']),
    props: [
      ...seat(),
      ...backrest(legSeat),
      { kind: 'pad', size: [0.46, 0.09, 0.2], pos: [0, 0.645, 0.3] },
      tube([0.3, 0.3, 0.3], [0.3, 0.64, 0.3], 0.025),
      { kind: 'follow', at: 'calfBack', shape: 'roller', size: [0.36, 0.05, 0] },
      ...kneeAxisLinks('calfBack', 0.5, 0.42),
      { kind: 'stack', pos: [0.75, 0, -0.1], drive: 'calfBack', ratio: 0.8 },
      base(0, 1.0, 0.9),
    ],
    cameraYaw: 75,
    view: { targetY: 0.75 },
    works: 'legs',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Legs nearly straight, thigh pad locked down.' },
      { from: 0.12, to: 0.4, text: 'Curl the heels back under the seat.' },
      { from: 0.4, to: 0.55, text: 'Full squeeze with the hips still down.' },
      { from: 0.55, to: 1, text: 'Return slowly, stopping short of straight.' },
    ],
  },
  knee_flexion_lying: {
    id: 'knee_flexion_lying',
    name: 'Lying leg curl',
    duration: 3.2,
    keyframes: cycle({ ...proneBase, knee: 8 }, { ...proneBase, knee: 115 }, ['Straight', 'Curled']),
    props: [
      { kind: 'pad', size: [0.5, 0.1, 1.2], pos: [0, 0.45, 0.2] },
      ...pair((s) => tube([s * 0.2, 0.04, -0.25], [s * 0.2, 0.4, -0.25])),
      ...pair((s) => tube([s * 0.2, 0.04, 0.65], [s * 0.2, 0.4, 0.65])),
      { kind: 'follow', at: 'calfBack', shape: 'roller', size: [0.36, 0.05, 0] },
      ...kneeAxisLinks('calfBack', 0.6, -0.43),
      { kind: 'stack', pos: [0.75, 0, 0.1], drive: 'calfBack', ratio: 0.8 },
      base(0.2, 1.3, 0.9),
    ],
    cameraYaw: 80,
    view: { targetY: 0.6 },
    works: 'legs',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Face down, knees just off the edge of the pad.' },
      { from: 0.12, to: 0.4, text: 'Curl the heels toward the glutes with the hips pressed down.' },
      { from: 0.4, to: 0.55, text: 'Squeeze at the top.' },
      { from: 0.55, to: 1, text: 'Slow negative, stopping short of straight.' },
    ],
  },
  hip_abduction: {
    id: 'hip_abduction',
    name: 'Hip abduction',
    duration: 3.2,
    keyframes: cycle({ ...legSeat, knee: 92, hipAbd: 6 }, { ...legSeat, knee: 92, hipAbd: 36 }, ['Together', 'Apart']),
    props: [
      ...seat(),
      ...backrest(legSeat),
      ...pair((s) => ({ kind: 'follow', at: s < 0 ? 'kneeOutL' : 'kneeOutR', shape: 'pad', size: [0.05, 0.22, 0.17] }) as Prop),
      ...pair((s) => ({ kind: 'link', from: [s * 0.13, 0.4, 0.06], to: s < 0 ? 'kneeOutL' : 'kneeOutR', toOffset: [0, -0.1, 0], radius: 0.02, color: FRAME }) as Prop),
      { kind: 'stack', pos: [0, 0, -0.8], drive: 'kneeOutR', ratio: 1.3 },
      base(-0.3, 1.2),
    ],
    cameraYaw: 0,
    view: { targetY: 0.75, pitch: 22 },
    works: 'legs',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Knees against the inside of the pads.' },
      { from: 0.12, to: 0.4, text: 'Push the knees apart under control.' },
      { from: 0.4, to: 0.55, text: 'Pause at the widest comfortable point.' },
      { from: 0.55, to: 1, text: 'Return slowly. Do not let the stack rest.' },
    ],
  },
  hip_adduction: {
    id: 'hip_adduction',
    name: 'Hip adduction',
    duration: 3.2,
    keyframes: cycle({ ...legSeat, knee: 92, hipAbd: 38 }, { ...legSeat, knee: 92, hipAbd: 6 }, ['Apart', 'Together']),
    props: [
      ...seat(),
      ...backrest(legSeat),
      ...pair((s) => ({ kind: 'follow', at: s < 0 ? 'kneeInL' : 'kneeInR', shape: 'pad', size: [0.05, 0.22, 0.17] }) as Prop),
      ...pair((s) => ({ kind: 'link', from: [s * 0.04, 0.4, 0.06], to: s < 0 ? 'kneeInL' : 'kneeInR', toOffset: [0, -0.1, 0], radius: 0.02, color: FRAME }) as Prop),
      { kind: 'stack', pos: [0, 0, -0.8], drive: 'kneeInR', ratio: 1.3 },
      base(-0.3, 1.2),
    ],
    cameraYaw: 0,
    view: { targetY: 0.75, pitch: 22 },
    works: 'legs',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Legs open to a mild stretch, pads on the inner knees.' },
      { from: 0.12, to: 0.4, text: 'Squeeze the legs together smoothly.' },
      { from: 0.4, to: 0.55, text: 'Pause with the pads together.' },
      { from: 0.55, to: 1, text: 'Open slowly back to the stretch.' },
    ],
  },
  calf_raise: {
    id: 'calf_raise',
    name: 'Standing calf raise',
    duration: 2.8,
    keyframes: cycle({ knee: 3, ankle: -16, sh: { raise: 55, plane: 75, rot: 0 }, el: 138 }, { knee: 3, ankle: 30, sh: { raise: 55, plane: 75, rot: 0 }, el: 138 }, ['Stretch', 'Tiptoes']),
    props: [
      { kind: 'box', size: [0.7, 0.13, 0.3], pos: [0, 0.065, 0.13], color: FRAME },
      { kind: 'follow', at: 'shoulders', shape: 'pad', size: [0.52, 0.09, 0.18], offset: [0, 0.06, 0] },
      ...pair((s) => ({ kind: 'link', from: 'shoulders', fromOffset: [s * 0.25, 0.06, -0.05], to: [s * 0.25, 1.5, -0.7], radius: 0.022, color: FRAME }) as Prop),
      ...pair((s) => tube([s * 0.25, 0.04, -0.7], [s * 0.25, 1.75, -0.7])),
      { kind: 'stack', pos: [0, 0, -0.95], drive: 'shoulders', ratio: 2 },
      base(-0.4, 1.3),
    ],
    cameraYaw: 80,
    works: 'legs',
    hold: 'neutral',
    plant: { anchor: 'toes', y: 0.13, z: 0.08 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Heels dropped below the step. Deep stretch, knees soft.' },
      { from: 0.12, to: 0.4, text: 'Rise through the big toe as high as possible.' },
      { from: 0.4, to: 0.55, text: 'Hold the top for one second.' },
      { from: 0.55, to: 1, text: 'Lower slowly into the stretch. No bouncing.' },
    ],
  },
  seated_calf_raise: {
    id: 'seated_calf_raise',
    name: 'Seated calf raise',
    duration: 2.8,
    keyframes: cycle(
      { rootY: SEAT_Y, lean: 4, hip: 88, knee: 94, ankle: -14, sh: { raise: 40, plane: 25, rot: 0 }, el: 60 },
      { rootY: SEAT_Y, lean: 4, hip: 97, knee: 88, ankle: 30, sh: { raise: 40, plane: 25, rot: 0 }, el: 60 },
      ['Stretch', 'Tiptoes']
    ),
    props: [
      ...seat(),
      { kind: 'follow', at: 'knees', shape: 'pad', size: [0.46, 0.08, 0.18], offset: [0, 0.13, -0.06] },
      { kind: 'link', from: 'knees', fromOffset: [0, 0.13, -0.02], to: [0, 0.3, 1.1], radius: 0.022, color: FRAME },
      { kind: 'box', size: [0.6, 0.1, 0.2], pos: [0, 0.05, 0.58], color: FRAME },
      tube([0, 0.04, 1.1], [0, 0.3, 1.1]),
      { kind: 'cylinder', radius: 0.16, length: 0.05, pos: [0.08, 0.4, 0.95], rot: [0, 0, 90], color: '#23272e' },
      base(0.5, 1.4),
    ],
    cameraYaw: 80,
    view: { targetY: 0.7 },
    works: 'legs',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Balls of the feet on the block, pad snug on the lower thighs.' },
      { from: 0.12, to: 0.4, text: 'Drive the knees up by pointing the toes.' },
      { from: 0.4, to: 0.55, text: 'Hold the top for one second.' },
      { from: 0.55, to: 1, text: 'Lower the heels slowly into a full stretch.' },
    ],
  },
  curl: {
    id: 'curl',
    name: 'Biceps curl',
    duration: 3,
    keyframes: cycle({ ...SEATED, lean: 14, sh: { raise: 52, plane: 6, rot: 0 }, el: 16 }, { ...SEATED, lean: 14, sh: { raise: 52, plane: 6, rot: 0 }, el: 132 }, ['Extended', 'Curled']),
    props: [
      ...seat(),
      { kind: 'follow', at: 'upperArms', shape: 'pad', size: [0.5, 0.34, 0.07], align: 'upperArm', offset: [0, 0, -0.09] },
      tube([0, 0.04, 0.5], [0, 0.78, 0.42], 0.04),
      ...pair((s) => ({ kind: 'link', from: 'elbows', fromOffset: [s * 0.32, 0, 0], to: 'hands', toOffset: [s * 0.32, 0, 0], radius: 0.02, color: FRAME }) as Prop),
      { kind: 'grip', fallback: 'ez_bar' },
      { kind: 'stack', pos: [0, 0, 1.05], drive: 'hands', ratio: 0.8 },
      base(0.45, 1.4),
    ],
    cameraYaw: 75,
    view: { targetY: 0.9 },
    works: 'arms',
    hold: 'under',
    gripPlane: { close: -4, shoulder: 0, wide: 12 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Upper arms flat on the pad, arms nearly straight.' },
      { from: 0.12, to: 0.4, text: 'Curl until the forearms are almost vertical.' },
      { from: 0.4, to: 0.55, text: 'Squeeze the biceps hard.' },
      { from: 0.55, to: 1, text: 'Lower slowly, keep tension at the bottom.' },
    ],
  },
  triceps_pushdown: {
    id: 'triceps_pushdown',
    name: 'Triceps pushdown',
    duration: 2.8,
    keyframes: cycle({ ...STAND, lean: 10, sh: { raise: 6, plane: 5, rot: 0 }, el: 112 }, { ...STAND, lean: 10, sh: { raise: 6, plane: 5, rot: 0 }, el: 6 }, ['Top', 'Lockout']),
    props: cableTower(0.85, [0, 2.2, 0.42], 'straight_bar'),
    cameraYaw: 75,
    view: { targetY: 1.1, dist: 4.2 },
    works: 'arms',
    plant: FLOOR,
    gripPlane: { close: 0, shoulder: 0, wide: 10 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Elbows pinned to the ribs, forearms just above parallel.' },
      { from: 0.12, to: 0.4, text: 'Push down until the arms are straight. Elbows do not move.' },
      { from: 0.4, to: 0.55, text: 'Squeeze the triceps at lockout.' },
      { from: 0.55, to: 1, text: 'Let the forearms rise under control.' },
    ],
  },
  crunch: {
    id: 'crunch',
    name: 'Seated crunch',
    duration: 3,
    keyframes: cycle(
      { ...SEATED, lean: -8, sh: { raise: 128, plane: 35, rot: 0 }, el: 125 },
      { ...SEATED, lean: 14, spine: 36, headPitch: 22, sh: { raise: 128, plane: 35, rot: 0 }, el: 125 },
      ['Open', 'Crunched']
    ),
    props: [
      ...seat(),
      { kind: 'pad', size: [0.4, 0.3, 0.07], pos: torsoPoint({ ...SEATED, lean: -8 }, [0, 0.13, -0.16]), rot: [-8, 0, 0] },
      tube([0, 0.04, -0.2], torsoPoint({ ...SEATED, lean: -8 }, [0, 0.13, -0.2])),
      { kind: 'follow', at: 'chest', shape: 'pad', size: [0.36, 0.15, 0.08], align: 'chest', offset: [0, 0.1, 0.05] },
      ...pair((s) => ({ kind: 'link', from: [s * 0.25, 0.78, -0.22], to: 'chest', toOffset: [s * 0.2, 0.1, 0.04], radius: 0.02, color: FRAME }) as Prop),
      ...pair((s) => tube([s * 0.25, 0.04, -0.3], [s * 0.25, 0.78, -0.22])),
      { kind: 'stack', pos: [0, 0, -0.8], drive: 'chest', ratio: 1 },
      base(-0.3, 1.2),
    ],
    cameraYaw: 75,
    view: { targetY: 0.85 },
    works: 'trunk',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Back on the pad, hands on the handles, ribs open.' },
      { from: 0.12, to: 0.4, text: 'Exhale and curl the ribcage toward the pelvis.' },
      { from: 0.4, to: 0.55, text: 'Full squeeze. The spine rounds, the hips do not fold.' },
      { from: 0.55, to: 1, text: 'Return slowly to a slight stretch.' },
    ],
  },
  hip_hinge: {
    id: 'hip_hinge',
    name: 'Back extension',
    duration: 3.4,
    keyframes: cycle(
      { lean: 40, rootZ: 0.1, hip: -40, knee: 2, ankle: 10, sh: { raise: 42, plane: -25, rot: 0 }, el: 150 },
      { lean: 118, rootZ: 0.1, hip: -40, knee: 2, ankle: 10, sh: { raise: 42, plane: -25, rot: 0 }, el: 150 },
      ['Top', 'Hinged']
    ),
    props: [
      { kind: 'pad', size: [0.44, 0.26, 0.09], pos: [0, 0.8, 0.12], rot: [40, 0, 0] },
      { kind: 'cylinder', radius: 0.05, length: 0.42, pos: [0, 0.36, -0.54], rot: [0, 0, 90] },
      { kind: 'follow', at: 'feet', shape: 'plate', size: [0.5, 0.03, 0.3], align: 'foot', offset: [0, -0.02, 0.02] },
      tube([0, 0.06, -0.6], [0, 0.72, 0.14], 0.04),
      tube([0, 0.04, 0.3], [0, 0.72, 0.14], 0.035),
      base(-0.15, 1.1),
    ],
    cameraYaw: 80,
    view: { targetY: 0.8 },
    works: 'trunk',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Body in a straight line from heel to head. Glutes squeezed.' },
      { from: 0.12, to: 0.4, text: 'Hinge at the hips with a long spine. Slow descent.' },
      { from: 0.4, to: 0.55, text: 'Torso below parallel with the back flat.' },
      { from: 0.55, to: 1, text: 'Drive the hips into the pad and rise to straight, not past it.' },
    ],
  },
  straight_arm_pulldown: {
    id: 'straight_arm_pulldown',
    name: 'Straight-arm pulldown',
    duration: 3.2,
    keyframes: cycle(
      { ...STAND, hip: 14, knee: 14, ankle: 0, lean: 20, sh: { raise: 128, plane: 8, rot: 0 }, el: 14 },
      { ...STAND, hip: 14, knee: 14, ankle: 0, lean: 20, sh: { raise: 10, plane: 8, rot: 0 }, el: 14 },
      ['Reach', 'Hips']
    ),
    props: cableTower(1.15, [0, 2.2, 0.78], 'straight_bar'),
    cameraYaw: 75,
    view: { targetY: 1.1, dist: 4.4 },
    works: 'arms',
    plant: FLOOR,
    gripPlane: { close: 0, shoulder: 0, wide: 12 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Hinge slightly, arms long and overhead, lats stretched.' },
      { from: 0.12, to: 0.4, text: 'Sweep the bar down in an arc with the elbows locked soft.' },
      { from: 0.4, to: 0.55, text: 'Bar at the thighs. Squeeze the lats.' },
      { from: 0.55, to: 1, text: 'Let the bar rise slowly without bending the elbows.' },
    ],
  },
  lying_press: {
    id: 'lying_press',
    name: 'Bench press',
    duration: 3.4,
    keyframes: cycle({ ...benchBase, sh: { raise: 72, plane: 118, rot: 75 }, el: 108 }, { ...benchBase, sh: { raise: 88, plane: 32, rot: 75 }, el: 8 }, ['Chest', 'Lockout']),
    props: [
      { kind: 'pad', size: [0.36, 0.1, 1.25], pos: [0, 0.45, -0.42] },
      ...pair((s) => tube([s * 0.14, 0.04, -0.9], [s * 0.14, 0.38, -0.9])),
      ...pair((s) => tube([s * 0.14, 0.04, 0.05], [s * 0.14, 0.38, 0.05])),
      { kind: 'grip', fallback: 'barbell' },
      ...smithRails(-0.5),
    ],
    cameraYaw: 55,
    view: { targetY: 0.7, dist: 4.6, pitch: 20 },
    works: 'arms',
    gripPlane: { close: -25, shoulder: -10, wide: 0 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Bar on the lower chest, forearms vertical, shoulder blades squeezed.' },
      { from: 0.12, to: 0.4, text: 'Press straight up. Feet planted, hips on the bench.' },
      { from: 0.4, to: 0.55, text: 'Arms straight without bouncing the elbows.' },
      { from: 0.55, to: 1, text: 'Lower under control to the same spot on the chest.' },
    ],
  },
  bent_over_row: {
    id: 'bent_over_row',
    name: 'Bent-over row',
    duration: 3.2,
    keyframes: cycle(
      { lean: 58, hip: 28, hipAbd: 8, knee: 32, ankle: -4, headPitch: -30, sh: { raise: 60, plane: 8, rot: 0 }, el: 8 },
      { lean: 58, hip: 28, hipAbd: 8, knee: 32, ankle: -4, headPitch: -30, sh: { raise: -8, plane: -30, rot: -30 }, el: 100 },
      ['Hang', 'Row']
    ),
    props: [{ kind: 'grip', fallback: 'barbell' }, ...smithRails(0.42)],
    cameraYaw: 70,
    view: { targetY: 0.8, dist: 4.6 },
    works: 'arms',
    plant: FLOOR,
    phaseCues: [
      { from: 0, to: 0.12, text: 'Hinge to a flat back, bar hanging under the shoulders.' },
      { from: 0.12, to: 0.4, text: 'Row the bar to the lower ribs. Elbows drive back.' },
      { from: 0.4, to: 0.55, text: 'Squeeze the shoulder blades. Torso does not rise.' },
      { from: 0.55, to: 1, text: 'Lower slowly to straight arms.' },
    ],
  },
  dip: {
    id: 'dip',
    name: 'Assisted dip',
    duration: 3.2,
    keyframes: cycle(
      { ...kneeling, lean: 6, sh: { raise: -4, plane: -10, rot: 0 }, el: 6 },
      { ...kneeling, lean: 20, headPitch: -10, sh: { raise: -70, plane: -12, rot: 0 }, el: 84 },
      ['Top', 'Bottom']
    ),
    props: [
      ...pair((s) => ({ kind: 'follow', at: s < 0 ? 'handL' : 'handR', shape: 'bar', size: [0.6, 0.017, 0], rot: [0, 90, 0], offset: [0, -0.02, -0.12], color: STEEL }) as Prop),
      { kind: 'follow', at: 'knees', shape: 'pad', size: [0.44, 0.07, 0.3], offset: [0, -0.09, -0.12] },
      { kind: 'link', from: 'knees', fromOffset: [0, -0.12, -0.25], to: [0, 0.55, -0.72], radius: 0.022, color: FRAME },
      ...pair((s) => tube([s * 0.24, 1.06, -0.42], [s * 0.12, 1.06, -0.75])),
      { kind: 'stack', pos: [0, 0, -0.8], drive: 'knees', ratio: 1, height: 2.3 },
      base(-0.4, 1.2),
    ],
    cameraYaw: 70,
    view: { targetY: 1.0, dist: 4.4 },
    works: 'arms',
    hold: 'neutral',
    plant: { anchor: 'hands', y: 1.08, z: 0 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Arms straight, shoulders down away from the ears.' },
      { from: 0.12, to: 0.4, text: 'Lower with a slight forward lean, elbows tracking back.' },
      { from: 0.4, to: 0.55, text: 'Upper arms about level. Do not sink into the shoulders.' },
      { from: 0.55, to: 1, text: 'Press back up to straight arms.' },
    ],
  },
  pullup: {
    id: 'pullup',
    name: 'Assisted pull-up',
    duration: 3.6,
    keyframes: cycle(
      { ...kneeling, headPitch: -10, sh: { raise: 155, plane: 80, rot: 0 }, el: 8 },
      { ...kneeling, lean: -8, spine: -4, headPitch: -14, sh: { raise: 55, plane: 82, rot: 0 }, el: 130 },
      ['Hang', 'Chin over bar']
    ),
    props: [
      { kind: 'grip', fallback: 'wide_bar' },
      ...pair((s) => tube([s * 0.5, 2.14, 0.06], [s * 0.12, 2.3, -0.75])),
      { kind: 'follow', at: 'knees', shape: 'pad', size: [0.44, 0.07, 0.3], offset: [0, -0.09, -0.12] },
      { kind: 'link', from: 'knees', fromOffset: [0, -0.12, -0.25], to: [0, 0.55, -0.72], radius: 0.022, color: FRAME },
      { kind: 'stack', pos: [0, 0, -0.8], drive: 'knees', ratio: 1, height: 2.3 },
      base(-0.4, 1.2),
    ],
    cameraYaw: 35,
    view: { targetY: 1.2, dist: 4.8 },
    works: 'arms',
    plant: { anchor: 'hands', y: 2.12, z: 0.06 },
    gripPlane: { close: -48, shoulder: -24, wide: 0 },
    phaseCues: [
      { from: 0, to: 0.12, text: 'Full hang, knees on the pad, shoulders relaxed up.' },
      { from: 0.12, to: 0.4, text: 'Pull the shoulder blades down, then drive the elbows to the ribs.' },
      { from: 0.4, to: 0.55, text: 'Chin over the bar, chest lifted.' },
      { from: 0.55, to: 1, text: 'Lower all the way under control.' },
    ],
  },
  upright_row: {
    id: 'upright_row',
    name: 'Upright row',
    duration: 3,
    keyframes: cycle(
      { lean: 2, hip: 2, hipAbd: 10, knee: 5, ankle: -3, sh: { raise: 10, plane: 25, rot: 140 }, el: 6 },
      { lean: 2, hip: 2, hipAbd: 10, knee: 5, ankle: -3, sh: { raise: 82, plane: 82, rot: 140 }, el: 122 },
      ['Hang', 'Elbows high']
    ),
    props: [{ kind: 'grip', fallback: 'barbell' }, ...smithRails(0.2)],
    cameraYaw: 30,
    view: { dist: 4.6 },
    works: 'arms',
    plant: FLOOR,
    phaseCues: [
      { from: 0, to: 0.12, text: 'Bar at the thighs, shoulders down, chest tall.' },
      { from: 0.12, to: 0.4, text: 'Lead with the elbows, bar close to the body.' },
      { from: 0.4, to: 0.55, text: 'Elbows at shoulder height, no higher.' },
      { from: 0.55, to: 1, text: 'Lower slowly to straight arms.' },
    ],
  },
  dumbbell_lateral_raise: {
    id: 'dumbbell_lateral_raise',
    name: 'Seated dumbbell lateral raise',
    duration: 3,
    keyframes: cycle({ ...benchS, sh: { raise: 17, plane: 86, rot: 90 }, el: 14 }, { ...benchS, sh: { raise: 86, plane: 80, rot: 90 }, el: 16 }, ['Bottom', 'Shoulder height']),
    props: [...seat(benchS), ...backrest(benchS, 0.62), ...pair((s) => tube([s * 0.24, 0.04, -0.3], [s * 0.24, 0.04, 0.42], 0.03)), { kind: 'grip', fallback: 'dumbbells' }],
    cameraYaw: 20,
    view: { targetY: 0.9, dist: 3.7 },
    works: 'arms',
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Dumbbells by your sides, palms facing in, a slight bend in the elbows.' },
      { from: 0.12, to: 0.4, text: 'Raise the arms out to the sides, leading with the elbows.' },
      { from: 0.4, to: 0.55, text: 'Stop at shoulder height, palms facing the floor. No shrug.' },
      { from: 0.55, to: 1, text: 'Lower for a slow count of three.' },
    ],
  },
  dumbbell_lateral_raise_standing: {
    id: 'dumbbell_lateral_raise_standing',
    name: 'Dumbbell lateral raise',
    duration: 3,
    keyframes: cycle({ ...STAND, lean: 4, sh: { raise: 12, plane: 84, rot: 90 }, el: 14 }, { ...STAND, lean: 4, sh: { raise: 86, plane: 80, rot: 90 }, el: 16 }, ['Bottom', 'Shoulder height']),
    props: [{ kind: 'grip', fallback: 'dumbbells' }],
    cameraYaw: 20,
    view: { dist: 4.2 },
    works: 'arms',
    plant: FLOOR,
    hold: 'neutral',
    phaseCues: [
      { from: 0, to: 0.12, text: 'Dumbbells by your sides, palms facing in, a slight bend in the elbows.' },
      { from: 0.12, to: 0.4, text: 'Raise the arms out to the sides, leading with the elbows.' },
      { from: 0.4, to: 0.55, text: 'Stop at shoulder height, palms facing the floor. No shrug.' },
      { from: 0.55, to: 1, text: 'Lower for a slow count of three.' },
    ],
  },
};
