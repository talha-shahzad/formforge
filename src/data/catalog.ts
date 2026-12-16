import type { Activation } from '@/components/form3d/Mannequin';
import { GENERATED_VARIATIONS } from './generated-variations';
import { EXERCISE_STEP, MACHINE_BY_ID, type Machine } from './machines';
import type { MotionId } from './motions';
import { RIGS } from './rigs';
import type { MuscleId } from './muscles';
import { SETUPS } from './setups';
import { SOURCE_EXERCISES, type SourceExercise } from './source-exercises';
import type { Variation } from './variation-types';
import { ADDED_VARIATIONS } from './variations-added';
import { VARIATIONS } from './variations';

export const SOURCE_CREDIT = 'Photos and steps: free-exercise-db (public domain)';

const merged = new Map<string, Variation[]>();

/** Every exercise done on a machine: the hand-written variations first, then the rest of the database's, then grips added to those. */
export function variationsFor(machineId: string): Variation[] {
  let list = merged.get(machineId);
  if (!list) {
    list = [...(VARIATIONS[machineId] ?? []), ...(GENERATED_VARIATIONS[machineId] ?? []), ...(ADDED_VARIATIONS[machineId] ?? [])];
    // A 3D set-up written in rigs.ts replaces the generator's "no 3D figure".
    list = list.map((v) => (RIGS[`${machineId}/${v.id}`] ? { ...v, rig: RIGS[`${machineId}/${v.id}`] } : v));
    merged.set(machineId, list);
  }
  return list;
}

export function sourceFor(variation: Variation | undefined): SourceExercise | null {
  return variation?.source ? (SOURCE_EXERCISES[variation.source] ?? null) : null;
}

/** Full name of an exercise, as the database gives it. */
export function exerciseName(variation: Variation): string {
  return variation.title ?? sourceFor(variation)?.name ?? variation.name;
}

/**
 * How to set the station and yourself up for one exercise: the station's own adjustments (seat,
 * pads, pin, safeties), then what this exercise adds (pulley height, handle, grip, bench, stance).
 * An exercise done a different way round on the same station replaces the station's lines.
 */
export function setupFor(machine: Machine, variation: Variation | undefined): string[] {
  const own = variation ? SETUPS[`${machine.id}/${variation.id}`] : undefined;
  if (own && !Array.isArray(own)) return own.instead;
  const mine = own ?? [];
  // The exercise's lines go at the step the station marks for them, or after its last one.
  return machine.setup.includes(EXERCISE_STEP) ? machine.setup.flatMap((line) => (line === EXERCISE_STEP ? mine : [line])) : [...machine.setup, ...mine];
}

/**
 * The movement, step by step. Hand-written steps come first: this variation's own, or the
 * machine's for its main exercise. Everything else uses the database's steps.
 */
export function stepsFor(machine: Machine, variation: Variation | undefined): { steps: string[]; fromDatabase: boolean } {
  if (variation?.steps) return { steps: variation.steps, fromDatabase: false };
  if (machine.execution.length && (!variation || variation === variationsFor(machine.id)[0])) return { steps: machine.execution, fromDatabase: false };
  const source = sourceFor(variation);
  if (source?.steps.length) return { steps: source.steps, fromDatabase: true };
  return { steps: machine.execution, fromDatabase: false };
}

/**
 * Whether the station's cues and common mistakes apply to this exercise. A shared station's are
 * general. A single machine's are written for its own movement, so they are kept off an exercise
 * that moves differently (a straight-arm pulldown on the lat pulldown, a bench press in the Smith).
 */
export function stationAdviceApplies(machine: Machine, variation: Variation | undefined): boolean {
  if (machine.multi || !variation) return true;
  if (variation === variationsFor(machine.id)[0]) return true;
  return variation.rig.motion === undefined;
}

/**
 * Photos for machines the exercise database has no picture of. Unlike the database's public-domain
 * photos, these come under licences that require the credit to be shown wherever the photo is.
 */
const MACHINE_PHOTOS: Record<string, { photo: number; credit: string }> = {
  lateral_raise_machine: {
    photo: require('../../assets/machines/lateral_raise_machine.jpg'),
    credit: 'Photo: "Shoulder Fly Machine" by Aliva Sahoo, CC BY-SA 4.0, via Wikimedia Commons',
  },
};

/** The machine's own photo and its credit line, when the exercise database has none. */
export function machineOwnPhoto(machineId: string) {
  return MACHINE_PHOTOS[machineId] ?? null;
}

/** A real photo of the machine: the start position of its first exercise that has one, else its own photo. */
export function machinePhoto(machineId: string): number | null {
  for (const v of variationsFor(machineId)) {
    const photo = sourceFor(v)?.photos[0];
    if (photo != null) return photo;
  }
  return MACHINE_PHOTOS[machineId]?.photo ?? null;
}

/**
 * The exercise a logged set was for. Sets logged before the app tracked exercises carry no id
 * and count as the machine's main exercise.
 */
export function exerciseOf(machineId: string, variationId: string | null | undefined): Variation | undefined {
  const list = variationsFor(machineId);
  return (variationId ? list.find((v) => v.id === variationId) : undefined) ?? list[0];
}

/** What to call a group of logged sets: the machine for its main exercise, otherwise the exercise and where it was done. */
export function exerciseTitle(machineId: string, variationId: string | null | undefined): { title: string; on: string | null } {
  const machine = MACHINE_BY_ID[machineId];
  const list = variationsFor(machineId);
  const variation = exerciseOf(machineId, variationId);
  if (!machine) return { title: machineId, on: null };
  if (!variation || (variation === list[0] && !machine.multi)) return { title: machine.name, on: null };
  return { title: exerciseName(variation), on: machine.name };
}

/** The muscles a logged set worked. */
export function musclesOf(machineId: string, variationId: string | null | undefined): { primary: MuscleId[]; secondary: MuscleId[] } {
  const machine = MACHINE_BY_ID[machineId];
  if (!machine) return { primary: [], secondary: [] };
  const variation = variationId || machine.multi ? exerciseOf(machineId, variationId) : undefined;
  return variation ?? machine;
}

/** Which muscles the 3D figure and the body map light up. */
export function activationOf(variation: Variation | undefined, machine: Machine): Activation {
  const out: Activation = {};
  for (const m of variation?.secondary ?? machine.secondary) out[m] = 1;
  for (const m of variation?.primary ?? machine.primary) out[m] = 2;
  delete out.cardio;
  return out;
}

/** Movements, other than its own, that a machine's 3D scene is built for. */
const ALSO_ON: Record<string, MotionId[]> = {
  lat_pulldown: ['straight_arm_pulldown'],
  triceps_pushdown: ['straight_arm_pulldown'],
  smith_machine: ['lying_press', 'bent_over_row', 'upright_row'],
  assisted_pullup: ['dip'],
};

/** True when the 3D figure shows the nearest movement in the library on a different machine. */
export function isApproximate(variation: Variation | undefined, machine: Machine): boolean {
  const motion = variation?.rig.motion;
  if (variation?.rig.approximate) return true;
  // A set-up from rigs.ts names the movement built for that exercise.
  if (variation && RIGS[`${machine.id}/${variation.id}`]) return false;
  return !!motion && motion !== 'none' && motion !== machine.motion && !(ALSO_ON[machine.id] ?? []).includes(motion);
}
