import type { MotionId } from './motions';
import type { MuscleId } from './muscles';

export type Grip = 'overhand' | 'underhand' | 'neutral';
export type Width = 'close' | 'shoulder' | 'wide';
export type Stance = 'narrow' | 'shoulder' | 'wide' | 'high' | 'low';
export type Handle =
  | 'wide_bar'
  | 'straight_bar'
  | 'v_bar'
  | 'parallel_bar'
  | 'rope'
  | 'single_handle'
  | 'ez_bar'
  | 'machine_handles'
  | 'barbell'
  /** A dumbbell in each hand. */
  | 'dumbbells'
  | 'none';

/** How the 3D figure and its equipment are set up for a variation. Every field is optional. */
export type VariationRig = {
  /** Movement pattern. Defaults to the machine's own. */
  motion?: MotionId;
  handle?: Handle;
  grip?: Grip;
  width?: Width;
  stance?: Stance;
  /** One arm or one leg at a time. */
  unilateral?: boolean;
  /** The 3D figure shows the closest movement in the library, on a different machine. */
  approximate?: boolean;
};

export type Variation = {
  /** Unique within its machine, snake_case. */
  id: string;
  /** Short label for the selector, e.g. "Wide grip". */
  name: string;
  /**
   * Full name, for a grip or handle the database has no entry of its own for. Without it the name
   * comes from the database entry.
   */
  title?: string;
  /**
   * Exercise id in free-exercise-db (https://github.com/yuhonas/free-exercise-db, public domain).
   * Photos and step-by-step technique come from that entry. Null when the database has no match.
   */
  source: string | null;
  /** Bar, handle or machine setting this variation needs. */
  equipment: string;
  /** One sentence on what this variation changes compared with the standard one. Hand-written entries only. */
  focus?: string;
  /** Hand-written steps, for a variation whose database entry describes a different grip or handle. */
  steps?: string[];
  /** Said under the photos when they are borrowed from the nearest exercise in the database. */
  photoNote?: string;
  primary: MuscleId[];
  secondary: MuscleId[];
  rig: VariationRig;
};
