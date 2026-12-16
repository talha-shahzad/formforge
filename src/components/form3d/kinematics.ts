/**
 * Forward kinematics for the 3D figure. Pure maths, no React: the figure, the equipment that
 * moves with it and the pose checks in scripts/ all read the same solved pose.
 *
 * Relative imports are type-only on purpose so this file also runs under plain Node.
 */
import * as THREE from 'three';
import type { BodyAnchor, Keyframe, LimbFrame, Motion, Plant, Pose, Vec3 } from '../../data/motions';
import type { VariationRig } from '../../data/variation-types';

export const DEG = Math.PI / 180;

/** Body dimensions in metres, for a figure about 1.76 m tall. */
export const BODY = {
  pelvisY: 0.95,
  chestY: 0.22,
  shoulderX: 0.2,
  shoulderY: 0.27,
  upperArm: 0.29,
  forearm: 0.25,
  palm: 0.07,
  hipX: 0.095,
  thigh: 0.43,
  shin: 0.42,
  sole: 0.09,
  footMid: 0.07,
  toe: 0.16,
} as const;

export const ANCHORS: BodyAnchor[] = [
  'handL', 'handR', 'hands', 'elbowL', 'elbowR', 'elbows', 'forearmL', 'forearmR', 'upperArmL', 'upperArmR', 'upperArms',
  'shoulderL', 'shoulderR', 'shoulders', 'chest', 'back', 'hips',
  'kneeL', 'kneeR', 'knees', 'kneeOutL', 'kneeOutR', 'kneeInL', 'kneeInR',
  'ankleL', 'ankleR', 'ankles', 'shinFront', 'calfBack', 'footL', 'footR', 'feet', 'toes', 'grip',
];

export type Solved = {
  root: THREE.Vector3;
  /** Radians. */
  lean: number;
  spine: number;
  head: number;
  /** [left, right]. Arm rotations are local to the chest, leg rotations local to the pelvis. */
  arm: [THREE.Quaternion, THREE.Quaternion];
  elbow: [number, number];
  leg: [THREE.Quaternion, THREE.Quaternion];
  knee: [number, number];
  ankle: [number, number];
  /**
   * World orientation of each hand: its X runs along the knuckles (so along a bar it grips), -Y is where the
   * fingers point and +Z is where the palm faces.
   */
  hand: [THREE.Quaternion, THREE.Quaternion];
  /** World orientation of each foot: -Y is the sole, +Z the toes. The soles of both feet lie in one plane. */
  foot: [THREE.Quaternion, THREE.Quaternion];
  /** World positions of the points equipment can attach to. */
  at: Record<BodyAnchor, THREE.Vector3>;
  /** World orientation of the right-hand limb segments, for pads that turn with the body. */
  frame: Record<LimbFrame, THREE.Quaternion>;
};

export type SolveOptions = {
  plant?: Plant;
  /** One-sided variation: the left arm or leg stays out of the movement. */
  single?: 'arms' | 'legs' | null;
  /** Pose the idle left leg holds in a one-leg variation. */
  restLeg?: Pose | null;
  /** Where the cable comes from, and how far above the hands the handle's eye sits. */
  gripToward?: Vec3 | null;
  gripRise?: number;
  /** How the hands close on what they hold: knuckles up on a bar, knuckles down on a bar, or palms turned in. */
  hold?: 'over' | 'under' | 'neutral';
};

export function createSolved(): Solved {
  const at = {} as Record<BodyAnchor, THREE.Vector3>;
  for (const a of ANCHORS) at[a] = new THREE.Vector3();
  const q = () => new THREE.Quaternion();
  return {
    root: new THREE.Vector3(),
    lean: 0,
    spine: 0,
    head: 0,
    arm: [q(), q()],
    elbow: [0, 0],
    leg: [q(), q()],
    knee: [0, 0],
    ankle: [0, 0],
    hand: [q(), q()],
    foot: [q(), q()],
    at,
    frame: { torso: q(), chest: q(), upperArm: q(), forearm: q(), thigh: q(), shin: q(), foot: q() },
  };
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const axis = new THREE.Vector3();
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const qc = new THREE.Quaternion();
const chest0 = new THREE.Vector3();
const v = new THREE.Vector3();
const fore = new THREE.Vector3();
const fingers = new THREE.Vector3();
const palm = new THREE.Vector3();
const knuckles = new THREE.Vector3();
const basis = new THREE.Matrix4();
/** The wrist gives this much (as a sine) to line the knuckles up with a bar before the hand has to tilt on it. */
const WRIST_GIVE = 0.5;

/**
 * Orientation of a limb that hangs along -Y when relaxed.
 *  raise: elevation from hanging (0) through horizontal (90) to overhead (180); negative swings it behind the body.
 *  plane: where it is raised. 0 = straight ahead, 90 = out to its own side.
 *  rot:   which way the next joint bends. 0 = within the plane of elevation, 90 = square to it
 *         (forwards when the limb is out to the side).
 */
function limbQuat(out: THREE.Quaternion, side: number, raise: number, plane: number, rot: number) {
  axis.set(-Math.cos(plane), 0, side * Math.sin(plane));
  out.setFromAxisAngle(axis, raise);
  return out.multiply(qa.setFromAxisAngle(Y, side * (plane - rot)));
}

const REST_ARM = { raise: 14, plane: 35, rot: 0, el: 22 };
const REST_ARM_SEATED = { raise: 32, plane: 20, rot: 0, el: 62 };

export function solve(p: Pose, o: SolveOptions, out: Solved): Solved {
  const { at, frame } = out;
  out.lean = p.lean * DEG;
  out.spine = p.spine * DEG;
  out.head = p.headPitch * DEG;
  out.root.set(0, BODY.pelvisY + p.rootY, p.rootZ);

  frame.torso.setFromAxisAngle(X, out.lean);
  frame.chest.copy(frame.torso).multiply(qa.setFromAxisAngle(X, out.spine));
  chest0.set(0, BODY.chestY, 0).applyQuaternion(frame.torso).add(out.root);

  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const L = i ? 'R' : 'L';

    // Arm
    const idleArm = i === 0 && o.single === 'arms';
    const sh = idleArm ? (p.hip > 60 ? REST_ARM_SEATED : REST_ARM) : p.sh;
    const el = idleArm ? (sh as typeof REST_ARM).el : p.el;
    limbQuat(out.arm[i], side, sh.raise * DEG, sh.plane * DEG, sh.rot * DEG);
    out.elbow[i] = el * DEG;
    const shoulder = at[`shoulder${L}`].set(side * BODY.shoulderX, BODY.shoulderY, 0).applyQuaternion(frame.chest).add(chest0);
    qb.copy(frame.chest).multiply(out.arm[i]);
    const elbow = at[`elbow${L}`].set(0, -BODY.upperArm, 0).applyQuaternion(qb).add(shoulder);
    at[`upperArm${L}`].set(0, -BODY.upperArm * 0.6, 0).applyQuaternion(qb).add(shoulder);
    if (i) frame.upperArm.copy(qb);
    qb.multiply(qa.setFromAxisAngle(X, -out.elbow[i]));
    at[`hand${L}`].set(0, -(BODY.forearm + BODY.palm), 0).applyQuaternion(qb).add(elbow);
    at[`forearm${L}`].set(0, -BODY.forearm * 0.55, 0).applyQuaternion(qb).add(elbow);
    if (i) frame.forearm.copy(qb);

    // Hand. A bar runs across the body, so the knuckles line up with X; otherwise the palms turn in.
    const hold = idleArm ? 'neutral' : (o.hold ?? 'over');
    fore.set(0, -1, 0).applyQuaternion(qb);
    if (hold !== 'neutral' && Math.abs(fore.x) < 0.85) {
      const keep = Math.sign(fore.x) * Math.max(0, Math.abs(fore.x) - WRIST_GIVE);
      fingers.set(keep, fore.y, fore.z).normalize();
      palm.crossVectors(X, fingers).normalize();
      if (hold === 'under') palm.negate();
    } else {
      fingers.copy(fore);
      // Towards the body's centre line, and downwards once the arm is out to the side.
      v.set(-side, -0.35, 0);
      palm.copy(v).addScaledVector(fingers, -v.dot(fingers)).normalize();
    }
    knuckles.crossVectors(palm, fingers);
    out.hand[i].setFromRotationMatrix(basis.makeBasis(knuckles, fingers.negate(), palm));

    // Leg
    const lp = i === 0 && o.single === 'legs' && o.restLeg ? o.restLeg : p;
    limbQuat(out.leg[i], side, lp.hip * DEG, lp.hipAbd * DEG, 0);
    // Stance width: the whole leg swings out from the hip.
    if (lp.spread) out.leg[i].premultiply(qa.setFromAxisAngle(Z, side * lp.spread * DEG));
    out.knee[i] = lp.knee * DEG;
    out.ankle[i] = lp.ankle * DEG;
    v.set(side * BODY.hipX, 0, 0).add(out.root);
    qc.copy(out.leg[i]);
    const knee = at[`knee${L}`].set(0, -BODY.thigh, 0).applyQuaternion(qc).add(v);
    at[`kneeOut${L}`].set(side * 0.1, 0.03, 0).applyQuaternion(qc).add(knee);
    at[`kneeIn${L}`].set(-side * 0.09, 0.03, 0).applyQuaternion(qc).add(knee);
    if (i) frame.thigh.copy(qc);
    qc.multiply(qa.setFromAxisAngle(X, out.knee[i]));
    const ankle = at[`ankle${L}`].set(0, -BODY.shin, 0).applyQuaternion(qc).add(knee);
    if (i) {
      frame.shin.copy(qc);
      at.shinFront.set(0, 0.07, 0.085).applyQuaternion(qc).add(ankle).setX(0);
      at.calfBack.set(0, 0.07, -0.085).applyQuaternion(qc).add(ankle).setX(0);
    }
    qc.multiply(qa.setFromAxisAngle(X, out.ankle[i]));
    // With the knees apart the shin leans, but the ankle gives: the sole stays flat on the floor or foot plate.
    // So the sole's normal has no sideways part, and both feet share it.
    palm.set(0, 1, 0).applyQuaternion(qc).setX(0);
    if (palm.lengthSq() > 1e-4) {
      palm.normalize();
      fingers.set(0, 0, 1).applyQuaternion(qc);
      fingers.addScaledVector(palm, -fingers.dot(palm)).normalize();
      knuckles.crossVectors(palm, fingers);
      out.foot[i].setFromRotationMatrix(basis.makeBasis(knuckles, palm, fingers));
      if (i) {
        // What a foot plate lines up with: the same, with the toes straight ahead.
        fingers.setX(0).normalize();
        knuckles.crossVectors(palm, fingers);
        frame.foot.setFromRotationMatrix(basis.makeBasis(knuckles, palm, fingers));
      }
    } else {
      out.foot[i].copy(qc);
      if (i) frame.foot.copy(qc);
    }
    at[`foot${L}`].set(0, -BODY.sole, BODY.footMid).applyQuaternion(out.foot[i]).add(ankle);
    if (i) at.toes.set(0, -BODY.sole, BODY.toe).applyQuaternion(out.foot[i]).add(ankle).setX(0);
  }

  const mid = (dst: BodyAnchor, a: BodyAnchor, b: BodyAnchor) => at[dst].addVectors(at[a], at[b]).multiplyScalar(0.5);
  mid('elbows', 'elbowL', 'elbowR');
  mid('upperArms', 'upperArmL', 'upperArmR');
  mid('knees', 'kneeL', 'kneeR');
  mid('ankles', 'ankleL', 'ankleR');
  mid('feet', 'footL', 'footR');
  mid('shoulders', 'shoulderL', 'shoulderR').add(v.set(0, 0.06, 0).applyQuaternion(frame.chest));
  if (o.single === 'arms') {
    at.hands.copy(at.handR);
    at.elbows.copy(at.elbowR);
    at.upperArms.copy(at.upperArmR);
  } else mid('hands', 'handL', 'handR');
  if (o.single === 'legs') {
    at.knees.copy(at.kneeR);
    at.ankles.copy(at.ankleR);
    at.feet.copy(at.footR);
  }
  at.chest.set(0, 0.17, 0.14).applyQuaternion(frame.chest).add(chest0);
  at.back.set(0, 0.2, -0.13).applyQuaternion(frame.chest).add(chest0);
  at.hips.copy(out.root);

  // Keep the planted point (feet on the floor, hands on a fixed bar) where the machine puts it.
  if (o.plant) {
    const a = at[o.plant.anchor];
    const dy = o.plant.y == null ? 0 : o.plant.y - a.y;
    const dz = o.plant.z == null ? 0 : o.plant.z - a.z;
    if (dy || dz) {
      out.root.y += dy;
      out.root.z += dz;
      for (const k of ANCHORS) {
        at[k].y += dy;
        at[k].z += dz;
      }
    }
  }

  at.grip.copy(at.hands);
  if (o.gripToward && o.gripRise) {
    v.set(o.gripToward[0], o.gripToward[1], o.gripToward[2]).sub(at.hands);
    if (v.lengthSq() > 1e-6) at.grip.addScaledVector(v.normalize(), o.gripRise);
  }
  return out;
}

const smoothstep = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Interpolates the keyframes at progress t in [0, 1]. */
export function poseAt(keyframes: Keyframe[], t: number): { pose: Pose; label: string } {
  let a = keyframes[0];
  let b = keyframes[keyframes.length - 1];
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (t >= keyframes[i].t && t <= keyframes[i + 1].t) {
      a = keyframes[i];
      b = keyframes[i + 1];
      break;
    }
  }
  const k = smoothstep(Math.min(1, Math.max(0, (t - a.t) / Math.max(1e-6, b.t - a.t))));
  const pa = a.pose;
  const pb = b.pose;
  const pose: Pose = {
    lean: lerp(pa.lean, pb.lean, k),
    spine: lerp(pa.spine, pb.spine, k),
    headPitch: lerp(pa.headPitch, pb.headPitch, k),
    sh: { raise: lerp(pa.sh.raise, pb.sh.raise, k), plane: lerp(pa.sh.plane, pb.sh.plane, k), rot: lerp(pa.sh.rot, pb.sh.rot, k) },
    el: lerp(pa.el, pb.el, k),
    hip: lerp(pa.hip, pb.hip, k),
    hipAbd: lerp(pa.hipAbd, pb.hipAbd, k),
    spread: lerp(pa.spread, pb.spread, k),
    knee: lerp(pa.knee, pb.knee, k),
    ankle: lerp(pa.ankle, pb.ankle, k),
    rootY: lerp(pa.rootY, pb.rootY, k),
    rootZ: lerp(pa.rootZ, pb.rootZ, k),
  };
  return { pose, label: (k < 0.5 ? a.label : b.label) ?? '' };
}

/** Adjusts a pose for a variation's grip width, grip style and stance. Mutates and returns it. */
export function applyRig(pose: Pose, rig: VariationRig, motion: Motion): Pose {
  if (motion.gripPlane) {
    let d = rig.width ? motion.gripPlane[rig.width] : 0;
    if (rig.grip === 'underhand') d -= 10;
    else if (rig.grip === 'neutral') d -= 5;
    pose.sh.plane = Math.min(95, Math.max(0, pose.sh.plane + d));
  }
  if (motion.works === 'legs' && rig.stance) {
    const wide = rig.stance === 'wide';
    const narrow = rig.stance === 'narrow';
    pose.spread = Math.max(0, pose.spread + (wide ? 8 : narrow ? -4 : 0));
    pose.hipAbd = Math.max(0, pose.hipAbd + (wide ? 6 : narrow ? -4 : 0));
  }
  return pose;
}

/** Half the gap between the hands for the narrower grips, in metres. A wide grip is left as authored. */
const HAND_X = { close: 0.09, shoulder: 0.2 } as const;

/**
 * The pose at progress t for a variation: the motion's keyframes, adjusted for grip and stance, with the
 * arms then swung in or out until the hands are the right distance apart for the handle being held.
 */
export function poseFor(motion: Motion, rig: VariationRig, t: number, o: SolveOptions, scratch: Solved): { pose: Pose; label: string } {
  const out = poseAt(motion.keyframes, t);
  const pose = applyRig(out.pose, rig, motion);
  if (motion.gripPlane && rig.width && rig.width !== 'wide' && !o.single) {
    const target = HAND_X[rig.width];
    const authored = pose.sh.plane;
    for (let i = 0; i < 5; i++) {
      const miss = solve(pose, o, scratch).at.handR.x - target;
      if (Math.abs(miss) < 0.012) break;
      pose.sh.plane = Math.min(authored + 45, Math.max(authored - 45, pose.sh.plane - miss * 110));
    }
  }
  return out;
}
