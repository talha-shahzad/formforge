/**
 * Everything the 3D view draws for one exercise: lights, floor, the machine and the figure on it.
 *
 * Plain three.js, no React: the app wraps it in Scene.tsx, scripts/preview-3d.mjs renders it on a PC.
 */
import * as THREE from 'three';
import type { Motion } from '../../data/motions';
import type { Handle, VariationRig } from '../../data/variation-types';
import { colors } from '../../theme';
import { createEquipment, GRIP_RISE, ONE_HANDED_AS_IS } from './Equipment';
import { createSolved, poseFor, solve, type SolveOptions } from './kinematics';
import { createMannequin, type Activation } from './Mannequin';

/** How the hands close on what they hold: the variation's grip, else what the handle dictates, else the movement's own. */
function holdFor(motion: Motion, rig: VariationRig, handle: Handle | null): NonNullable<SolveOptions['hold']> {
  if (rig.grip) return rig.grip === 'overhand' ? 'over' : rig.grip === 'underhand' ? 'under' : 'neutral';
  if (handle === 'v_bar' || handle === 'parallel_bar' || handle === 'rope' || handle === 'single_handle' || handle === 'dumbbells') return 'neutral';
  return motion.hold ?? 'over';
}

export type Stage = {
  object: THREE.Group;
  /** Shows the rep at progress t in [0, 1]. Returns the name of the phase it is in. */
  setTime(t: number): string;
  setMuscles(activation: Activation, show: boolean): void;
  /** Turns the lights with the camera (radians round the figure), so the side being looked at is the lit one. */
  setCamera(az: number): void;
  dispose(): void;
};

export function createStage(motion: Motion, rig: VariationRig): Stage {
  const object = new THREE.Group();

  // Studio light: soft from above, a key from the front, a cool rim from behind to lift the outline.
  object.add(new THREE.HemisphereLight('#dfe6f5', '#0c0d10', 0.55));
  const lights = new THREE.Group();
  object.add(lights);
  const light = (color: string, intensity: number, x: number, y: number, z: number) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    lights.add(l);
  };
  light('#ffffff', 2.1, 2.5, 4.5, 4);
  light('#c9d6ff', 0.55, -3.5, 2.5, 2);
  light('#9db7ff', 1.5, -2, 3.5, -4.5);

  const flat = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    object.add(mesh);
    return mesh;
  };
  const floor = flat(new THREE.CircleGeometry(2.6, 48), new THREE.MeshStandardMaterial({ color: colors.stageFloor, roughness: 0.9 }), 0);
  const grid = new THREE.GridHelper(5.2, 13, colors.stageGrid, colors.stageGridFaint);
  grid.position.y = 0.004;
  object.add(grid);
  const shadow = flat(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3 }), 0.012);

  const gripProp = motion.props.find((p) => p.kind === 'grip');
  // A planted stance cannot leave one leg behind, so one-leg versions of those are shown on both.
  const single = !!rig.unilateral && motion.works !== 'trunk' && !(motion.works === 'legs' && motion.plant);
  const handle: Handle | null = gripProp ? (rig.handle ?? gripProp.fallback) : null;
  const shown = single && handle && !ONE_HANDED_AS_IS.includes(handle) ? 'single_handle' : handle;
  const opts: SolveOptions = {
    plant: motion.plant,
    single: single ? (motion.works === 'legs' ? 'legs' : 'arms') : null,
    gripToward: gripProp?.toward ?? null,
    gripRise: shown ? GRIP_RISE[shown] : 0,
    hold: holdFor(motion, rig, shown),
  };
  // The pose the rep starts from: equipment measures its travel against it.
  const start = poseFor(motion, rig, 0, opts, createSolved()).pose;
  opts.restLeg = start;
  const rest = solve(start, opts, createSolved());
  const now = createSolved();
  const scratch = createSolved();
  const state = { now, rest };

  const equipment = createEquipment(motion.props, { handle, grip: rig.grip, single }, rest);
  const figure = createMannequin({ body: colors.mannequin, shorts: colors.mannequinShorts, primary: colors.muscleMain, secondary: colors.muscleAssist });
  object.add(equipment.object, figure.object);

  return {
    object,
    setTime(t) {
      const { pose, label } = poseFor(motion, rig, t, opts, scratch);
      solve(pose, opts, now);
      figure.pose(now);
      equipment.update(state);
      shadow.position.set(now.root.x, 0.012, now.root.z);
      return label;
    },
    setMuscles: figure.setActivation,
    setCamera(az) {
      lights.rotation.y = az;
    },
    dispose() {
      equipment.dispose();
      figure.dispose();
      for (const mesh of [floor, shadow]) {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
    },
  };
}
