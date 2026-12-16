import type { VariationRig } from './variation-types';

/**
 * The 3D set-up of exercises the generator files without one, keyed `station/exercise`.
 * This is how a free-weight exercise gets a 3D figure: write its movement in motions.ts, then name it here.
 */
export const RIGS: Record<string, VariationRig> = {
  'dumbbells/seated_side_lateral_raise': { motion: 'dumbbell_lateral_raise', handle: 'dumbbells' },
  'dumbbells/side_lateral_raise': { motion: 'dumbbell_lateral_raise_standing', handle: 'dumbbells' },
  'dumbbells/one_arm_side_laterals': { motion: 'dumbbell_lateral_raise_standing', handle: 'dumbbells', unilateral: true },
};
