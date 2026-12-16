/**
 * Draws a machine: its fixed frame plus the parts that travel with the figure.
 *
 * Plain three.js, no React: the app and scripts/preview-3d.mjs build the same objects.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Anchor, Prop, Vec3 } from '../../data/motions';
import type { Grip, Handle } from '../../data/variation-types';
import { colors } from '../../theme';
import { DEG, type Solved } from './kinematics';

const PAD = '#343940';
const FRAME = '#4d545e';
const STEEL = '#c3c9d2';
const PLATE = '#2a2e36';
const PLATE_LIFTED = '#5c6470';
const ROPE = '#d8c9a6';
const RUBBER = '#131518';

/** The pose being shown this frame and the pose at the start of the rep, shared with every moving part. */
export type RigState = { now: Solved; rest: Solved };

/** How far above the hands the cable meets each handle. */
export const GRIP_RISE: Record<Handle, number> = {
  wide_bar: 0.05,
  straight_bar: 0.05,
  ez_bar: 0.05,
  parallel_bar: 0.05,
  barbell: 0,
  v_bar: 0.17,
  rope: 0.2,
  single_handle: 0.14,
  machine_handles: 0,
  dumbbells: 0,
  none: 0,
};

/** Handles that stay what they are when only one hand works; any other becomes a single cable handle. */
export const ONE_HANDED_AS_IS: Handle[] = ['none', 'machine_handles', 'dumbbells'];

const UP = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const dir = new THREE.Vector3();

/** Stretches a unit-height cylinder between two points. */
function span(mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  const length = from.distanceTo(to);
  mesh.position.addVectors(from, to).multiplyScalar(0.5);
  mesh.scale.set(1, Math.max(length, 1e-4), 1);
  if (length > 1e-5) mesh.quaternion.setFromUnitVectors(UP, dir.subVectors(to, from).divideScalar(length));
}

export type EquipmentView = { object: THREE.Group; update(rig: RigState): void; dispose(): void };

export function createEquipment(props: Prop[], o: { handle: Handle | null; grip?: Grip; single: boolean }, rest: Solved): EquipmentView {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const updaters: ((rig: RigState) => void)[] = [];

  const standard = (color: string, roughness: number, metalness: number) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const mat = {
    frame: standard('#8b929d', 0.5, 0.35),
    steel: standard(STEEL, 0.28, 0.75),
    pad: standard(PAD, 0.6, 0.02),
    plate: standard(PLATE, 0.5, 0.45),
    lifted: standard(PLATE_LIFTED, 0.45, 0.5),
    rubber: standard(RUBBER, 0.85, 0),
    pulley: standard('#15171b', 0.55, 0.1),
    cable: standard('#dfe3ea', 0.45, 0.3),
    rope: standard(ROPE, 0.95, 0),
    pin: new THREE.MeshStandardMaterial({ color: colors.accent, emissive: colors.accent, emissiveIntensity: 0.45 }),
  };
  const tinted = new Map<string, THREE.MeshStandardMaterial>();
  /** A part given its own colour in the scene data; steel and frame grey map onto the shared materials. */
  const painted = (color: string | undefined, fallback: THREE.MeshStandardMaterial) => {
    if (!color) return fallback;
    if (color === STEEL) return mat.steel;
    if (color === FRAME) return mat.frame;
    if (!tinted.has(color)) tinted.set(color, standard(color, 0.55, 0.3));
    return tinted.get(color)!;
  };

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = root) => {
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  };
  const group = (parent: THREE.Object3D = root) => {
    const g = new THREE.Group();
    parent.add(g);
    return g;
  };
  const turn = (obj: THREE.Object3D, rot?: Vec3) => {
    if (rot) obj.rotation.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG);
    return obj;
  };
  /** A cylinder lying along X. */
  const rod = (length: number, radius: number, material: THREE.Material, parent: THREE.Object3D) => {
    const m = add(new THREE.CylinderGeometry(radius, radius, length, 14), material, parent);
    m.rotation.z = Math.PI / 2;
    return m;
  };
  const tube = (from: Vec3, to: Vec3, radius = 0.032, color: string | undefined = undefined, parent: THREE.Object3D = root) => {
    const f = new THREE.Vector3(...from);
    const t = new THREE.Vector3(...to);
    const length = f.distanceTo(t);
    // Run a little long at both ends so tubes that meet overlap instead of leaving a gap.
    const m = add(new THREE.CylinderGeometry(radius, radius, length + radius * 1.4, 12), painted(color, mat.frame), parent);
    m.position.addVectors(f, t).multiplyScalar(0.5);
    if (length > 1e-5) m.quaternion.setFromUnitVectors(UP, t.sub(f).divideScalar(length));
    return m;
  };
  const cushion = (size: Vec3, parent: THREE.Object3D) => add(new RoundedBoxGeometry(size[0], size[1], size[2], 3, Math.min(0.035, Math.min(...size) * 0.45)), mat.pad, parent);
  /** A stretchable strand: cable, rope or lever arm. */
  const strand = (radius: number, material: THREE.Material, parent: THREE.Object3D = root) => add(new THREE.CylinderGeometry(radius, radius, 1, 8), material, parent);
  const point = (out: THREE.Vector3, rig: RigState, anchor: Anchor, offset?: Vec3) => {
    if (typeof anchor === 'string') out.copy(rig.now.at[anchor]);
    else out.set(anchor[0], anchor[1], anchor[2]);
    return offset ? out.set(out.x + offset[0], out.y + offset[1], out.z + offset[2]) : out;
  };

  function barbell(length: number, parent: THREE.Object3D) {
    rod(length, 0.014, mat.steel, parent);
    for (const s of [-1, 1]) {
      const end = group(parent);
      end.position.x = s * (length / 2 - 0.17);
      rod(0.34, 0.025, mat.steel, end);
      rod(0.03, 0.04, mat.steel, end).position.x = -s * 0.15; // collar
      [0.2, 0.17].forEach((radius, k) => {
        const plate = add(new THREE.CylinderGeometry(radius, radius, 0.042, 24), mat.plate, end);
        plate.rotation.z = Math.PI / 2;
        plate.position.x = s * (k * 0.05 - 0.1);
        const hub = add(new THREE.CylinderGeometry(radius * 0.3, radius * 0.3, 0.046, 16), mat.lifted, end);
        hub.rotation.z = Math.PI / 2;
        hub.position.copy(plate.position);
      });
    }
  }

  const PLATES = 15;
  const PLATE_H = 0.034;
  const MOVING = 5;
  /** Selectorised weight stack. The pinned plates ride up their guide rods as the driving point travels. */
  function stack(p: Extract<Prop, { kind: 'stack' }>) {
    const height = p.height ?? 1.75;
    const ratio = p.ratio ?? 1;
    const g = group();
    g.position.set(...p.pos);
    for (const x of [-0.17, 0.17]) tube([x, 0, 0], [x, height, 0], 0.028, undefined, g);
    tube([-0.17, height, 0], [0.17, height, 0], 0.028, undefined, g);
    add(new THREE.BoxGeometry(0.42, 0.06, 0.16), mat.frame, g).position.y = 0.03;
    for (const x of [-0.085, 0.085]) add(new THREE.CylinderGeometry(0.011, 0.011, height - 0.1, 10), mat.steel, g).position.set(x, height / 2, 0);
    // Each run of plates is one mesh, with a gap between plates so they read as a stack.
    const plates = (first: number, count: number) => {
      const parts = [];
      for (let i = 0; i < count; i++) {
        const plate = new THREE.BoxGeometry(0.27, PLATE_H - 0.007, 0.1);
        plate.translate(0, 0.07 + (first + i + 0.5) * PLATE_H, 0);
        parts.push(plate);
      }
      const merged = mergeGeometries(parts);
      for (const part of parts) part.dispose();
      return merged;
    };
    add(plates(0, PLATES - MOVING), mat.plate, g);
    const moving = group(g);
    add(plates(PLATES - MOVING, MOVING), mat.lifted, moving);
    const restTop = 0.07 + PLATES * PLATE_H;
    add(new THREE.BoxGeometry(0.2, 0.04, 0.08), mat.steel, moving).position.y = restTop + 0.02;
    const pin = add(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 10), mat.pin, moving);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(0, 0.07 + (PLATES - MOVING + 0.5) * PLATE_H, 0.065);
    const cable = strand(0.005, mat.cable, g);
    updaters.push((rig) => {
      const lift = Math.min(height - restTop - 0.25, rig.now.at[p.drive].distanceTo(rig.rest.at[p.drive]) * ratio);
      moving.position.y = lift;
      span(cable, a.set(0, restTop + lift + 0.04, 0), b.set(0, height, 0));
    });
  }

  /** The bar or handle in the hands, and the strands that tie it to its cable. */
  function grip(p: Extract<Prop, { kind: 'grip' }>) {
    const given = o.handle ?? p.fallback;
    const kind: Handle = o.single && !ONE_HANDED_AS_IS.includes(given) ? 'single_handle' : given;
    if (kind === 'none') return;
    const cabled = p.toward != null;
    const perHand = kind === 'machine_handles' || kind === 'v_bar' || kind === 'rope' || kind === 'parallel_bar' || kind === 'single_handle' || kind === 'dumbbells';
    // Strands tie the handle to the one cable it hangs from. Handles on their own cables or lever arms have none.
    const stranded = cabled && (kind === 'v_bar' || kind === 'rope' || kind === 'single_handle');
    const reach = Math.abs(rest.at.handR.x - rest.at.handL.x);
    /** A rubber sleeve where a hand closes on a bar. */
    const sleeves = (parent: THREE.Object3D, half: number, radius: number) => {
      for (const s of [-1, 1]) rod(0.15, radius, mat.rubber, parent).position.x = s * half;
    };

    if (!perHand || kind === 'parallel_bar') {
      const bar = group();
      if (kind === 'barbell') barbell(1.9, bar);
      else if (kind === 'wide_bar') {
        // Lat bar: straight in the middle, the ends angled down, a rubber grip on each end.
        rod(0.98, 0.015, mat.steel, bar);
        for (const s of [-1, 1]) {
          const end = group(bar);
          end.position.set(s * 0.49, 0, 0);
          end.rotation.z = -s * 0.42;
          rod(0.24, 0.015, mat.steel, end).position.x = s * 0.11;
          rod(0.16, 0.019, mat.rubber, end).position.x = s * 0.14;
        }
        add(new THREE.TorusGeometry(0.024, 0.006, 8, 16), mat.steel, bar).position.y = 0.035;
      } else if (kind === 'ez_bar') {
        // The W of a curl bar: the hands sit on its sloped sections.
        const bends: [number, number][] = [[-0.44, 0], [-0.21, 0], [-0.13, 0.032], [-0.045, 0], [0.045, 0], [0.13, 0.032], [0.21, 0], [0.44, 0]];
        for (let i = 0; i < bends.length - 1; i++) tube([bends[i][0], 0, bends[i][1]], [bends[i + 1][0], 0, bends[i + 1][1]], 0.014, STEEL, bar);
        if (cabled) add(new THREE.TorusGeometry(0.024, 0.006, 8, 16), mat.steel, bar).position.y = 0.035;
      } else if (kind === 'parallel_bar') {
        rod(reach + 0.08, 0.014, mat.steel, bar).position.y = 0.03;
      } else {
        const length = Math.max(0.52, reach + 0.2);
        rod(length, 0.014, mat.steel, bar);
        sleeves(bar, reach / 2, 0.018);
        if (cabled) add(new THREE.TorusGeometry(0.024, 0.006, 8, 16), mat.steel, bar).position.y = 0.035;
      }
      updaters.push((rig) => bar.position.copy(rig.now.at.hands));
    }

    if (perHand) {
      // i = 0 is the hand at -X. One-handed, only the working hand (i = 1) holds anything.
      for (const i of o.single ? [1] : [0, 1]) {
        const side = i ? 1 : -1;
        const held = group();
        const anchor = i ? 'handR' : 'handL';
        const ends: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
        let strands: THREE.Mesh[] = [];
        if (kind === 'rope') {
          // The rope runs through the fist along the knuckles; its knob stops the little finger.
          rod(0.2, 0.013, mat.rope, held).position.x = side * 0.02;
          add(new THREE.SphereGeometry(0.026, 14, 10), mat.rubber, held).position.x = -side * 0.085;
          ends[0].set(side * 0.12, 0, 0);
          if (stranded) strands = [strand(0.012, mat.rope)];
        } else if (kind === 'dumbbells') {
          // A hex dumbbell: the handle through the fist, a six-sided head either side of it.
          rod(0.15, 0.015, mat.steel, held);
          for (const s of [-1, 1]) {
            const head = add(new THREE.CylinderGeometry(0.05, 0.05, 0.075, 6), mat.plate, held);
            head.rotation.z = Math.PI / 2;
            head.position.x = s * 0.105;
            rod(0.012, 0.032, mat.steel, held).position.x = s * 0.064;
          }
        } else {
          rod(0.135, 0.017, mat.rubber, held);
          ends[0].set(0.07, 0, 0);
          ends[1].set(-0.07, 0, 0);
          if (stranded) strands = [strand(0.006, mat.steel), strand(0.006, mat.steel)];
        }
        updaters.push((rig) => {
          held.position.copy(rig.now.at[anchor]);
          held.quaternion.copy(rig.now.hand[i]);
          strands.forEach((s, k) => span(s, rig.now.at.grip, a.copy(ends[k]).applyQuaternion(held.quaternion).add(held.position)));
        });
      }
      if (stranded && kind !== 'rope') {
        // The ring the cable clips to.
        const eye = group();
        add(new THREE.TorusGeometry(0.02, 0.006, 8, 16), mat.steel, eye);
        updaters.push((rig) => eye.position.copy(rig.now.at.grip));
      }
    }
  }

  function follow(p: Extract<Prop, { kind: 'follow' }>) {
    const outer = group();
    const inner = turn(group(outer), p.rot);
    if (p.shape === 'pad') cushion(p.size, inner);
    else if (p.shape === 'roller') add(new THREE.CylinderGeometry(p.size[1], p.size[1], p.size[0], 24), mat.pad, inner).rotation.z = Math.PI / 2;
    else if (p.shape === 'plate') add(new THREE.BoxGeometry(...p.size), painted(p.color, mat.frame), inner);
    else if (p.shape === 'barbell') barbell(p.size[0], inner);
    else rod(p.size[0], p.size[1], painted(p.color, mat.steel), inner);
    const offset = p.offset ? new THREE.Vector3(...p.offset) : null;
    updaters.push((rig) => {
      outer.position.copy(rig.now.at[p.at]);
      if (p.align) outer.quaternion.copy(rig.now.frame[p.align]);
      if (offset) outer.position.add(p.align ? a.copy(offset).applyQuaternion(outer.quaternion) : offset);
    });
  }

  for (const p of props) {
    switch (p.kind) {
      case 'box':
        turn(add(new THREE.BoxGeometry(...p.size), painted(p.color, mat.frame)), p.rot).position.set(...p.pos);
        break;
      case 'pad': {
        const g = turn(group(), p.rot);
        g.position.set(...p.pos);
        cushion(p.size, g);
        break;
      }
      case 'cylinder':
        turn(add(new THREE.CylinderGeometry(p.radius, p.radius, p.length, 24), painted(p.color, mat.pad)), p.rot).position.set(...p.pos);
        break;
      case 'tube':
        tube(p.from, p.to, p.radius, p.color);
        break;
      case 'pulley': {
        const g = group();
        g.position.set(...p.pos);
        if (p.axis === 'z') g.rotation.x = Math.PI / 2;
        else g.rotation.z = Math.PI / 2;
        const radius = p.radius ?? 0.075;
        add(new THREE.CylinderGeometry(radius, radius, 0.026, 20), mat.pulley, g);
        add(new THREE.CylinderGeometry(radius * 0.3, radius * 0.3, 0.05, 12), mat.steel, g);
        break;
      }
      case 'stack':
        stack(p);
        break;
      case 'link': {
        const radius = p.radius ?? 0.02;
        const mesh = strand(radius, radius < 0.01 ? painted(p.color, mat.cable) : painted(p.color, mat.frame));
        const from = new THREE.Vector3();
        const to = new THREE.Vector3();
        updaters.push((rig) => span(mesh, point(from, rig, p.from, p.fromOffset), point(to, rig, p.to, p.toOffset)));
        break;
      }
      case 'follow':
        follow(p);
        break;
      case 'grip':
        grip(p);
        break;
    }
  }

  return {
    object: root,
    update(rig) {
      for (const u of updaters) u(rig);
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of Object.values(mat)) m.dispose();
      for (const m of tinted.values()) m.dispose();
    },
  };
}
