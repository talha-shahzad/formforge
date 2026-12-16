/**
 * Where each muscle lies on the 3D figure's skin. Read by build-mannequin.mjs.
 *
 * Each area is an ellipsoid in one of these frames, in metres, in the pose the body is stored in:
 *   trunk     world axes with the floor at y = 0: +X the figure's left, +Z its front.
 *   upperArm  origin at the shoulder joint, the arm hanging along -Y, +Z to the front, +X outwards.
 *   forearm   origin at the elbow, hanging along -Y.
 *   thigh     origin at the hip joint, hanging along -Y.
 *   shin      origin at the knee, hanging along -Y.
 * Areas are written for the +X side; the app mirrors them, so an area that reaches the centre line
 * meets its twin there.
 *   at, size  centre and radii of the ellipsoid
 *   tilt      degrees the ellipsoid is turned about the frame's front-back axis
 *   facing    only skin whose surface faces this way counts (keeps front and back apart);
 *             facingMin is how squarely it must face it, from -1 (any way) to 1 (exactly)
 * Skin inside the ellipsoid lights up. A muscle is the union of its areas.
 *
 * Landmarks on this body: shorts waistband 1.03, narrowest waist 1.16, lower edge of the chest 1.27,
 * fullest chest 1.34, shoulder joints 1.44 at x = 0.2, base of the neck 1.55, hip joints 0.95.
 *
 * Check a change with: node scripts/preview-3d.mjs --bind --muscles <id>:2 --az 0,180
 */
export const MUSCLE_AREAS = {
  chest: [
    { frame: 'trunk', at: [0.085, 1.345, 0.1], size: [0.095, 0.08, 0.08], facing: [0, 0, 1], facingMin: 0.3 },
    { frame: 'trunk', at: [0.15, 1.375, 0.075], size: [0.062, 0.062, 0.075], facing: [0.4, 0, 1], facingMin: 0.25 },
    { frame: 'trunk', at: [0.09, 1.405, 0.09], size: [0.095, 0.05, 0.07], facing: [0, 0.2, 1], facingMin: 0.3 },
  ],
  front_delts: [{ frame: 'upperArm', at: [0, -0.035, 0.04], size: [0.058, 0.11, 0.058], facing: [0, 0, 1], facingMin: 0.3 }],
  side_delts: [{ frame: 'upperArm', at: [0.03, -0.04, 0], size: [0.062, 0.12, 0.06], facing: [1, 0.25, 0], facingMin: 0.3 }],
  rear_delts: [{ frame: 'upperArm', at: [0, -0.035, -0.04], size: [0.058, 0.11, 0.058], facing: [0, 0, -1], facingMin: 0.3 }],
  biceps: [{ frame: 'upperArm', at: [0, -0.18, 0.02], size: [0.07, 0.11, 0.07], facing: [0, 0, 1], facingMin: 0.25 }],
  triceps: [{ frame: 'upperArm', at: [0, -0.17, -0.02], size: [0.075, 0.125, 0.075], facing: [0, 0, -1], facingMin: 0.2 }],
  forearms: [{ frame: 'forearm', at: [0, -0.11, 0], size: [0.07, 0.14, 0.07] }],
  lats: [
    { frame: 'trunk', at: [0.13, 1.27, -0.065], size: [0.085, 0.13, 0.075], facing: [0.4, 0, -1], facingMin: 0.05 },
    { frame: 'trunk', at: [0.085, 1.15, -0.07], size: [0.07, 0.11, 0.05], facing: [0.1, 0, -1], facingMin: 0.3 },
  ],
  upper_back: [
    { frame: 'trunk', at: [0.06, 1.37, -0.095], size: [0.1, 0.075, 0.06], facing: [0, 0, -1], facingMin: 0.35 },
    { frame: 'trunk', at: [0.13, 1.385, -0.09], size: [0.07, 0.065, 0.065], facing: [0.2, 0, -1], facingMin: 0.3 },
  ],
  traps: [
    { frame: 'trunk', at: [0.08, 1.48, -0.045], size: [0.1, 0.05, 0.07], facing: [0, 0.6, -0.8], facingMin: 0.2 },
    { frame: 'trunk', at: [0.03, 1.535, -0.045], size: [0.055, 0.07, 0.05], facing: [0, 0, -1], facingMin: 0.1 },
    { frame: 'trunk', at: [0, 1.41, -0.09], size: [0.05, 0.1, 0.05], facing: [0, 0, -1], facingMin: 0.5 },
  ],
  lower_back: [{ frame: 'trunk', at: [0.045, 1.09, -0.07], size: [0.05, 0.11, 0.05], facing: [0, 0, -1], facingMin: 0.4 }],
  abs: [{ frame: 'trunk', at: [0.035, 1.15, 0.11], size: [0.055, 0.15, 0.065], facing: [0, 0, 1], facingMin: 0.45 }],
  obliques: [{ frame: 'trunk', at: [0.125, 1.12, 0.045], size: [0.05, 0.11, 0.09], facing: [1, 0, 0.5], facingMin: 0.3 }],
  glutes: [{ frame: 'trunk', at: [0.08, 0.93, -0.07], size: [0.095, 0.1, 0.075], facing: [0, 0, -1], facingMin: 0.15 }],
  quads: [{ frame: 'thigh', at: [0, -0.23, 0.03], size: [0.13, 0.2, 0.13], facing: [0.35, 0, 1], facingMin: -0.05 }],
  hamstrings: [{ frame: 'thigh', at: [0, -0.24, -0.03], size: [0.12, 0.19, 0.12], facing: [0, 0, -1], facingMin: 0.2 }],
  adductors: [{ frame: 'thigh', at: [-0.055, -0.14, 0], size: [0.055, 0.16, 0.08], facing: [-1, 0, 0], facingMin: 0.3 }],
  abductors: [{ frame: 'thigh', at: [0.075, 0.03, 0], size: [0.05, 0.1, 0.08], facing: [1, 0, 0], facingMin: 0.35 }],
  calves: [{ frame: 'shin', at: [0, -0.15, -0.02], size: [0.085, 0.15, 0.085], facing: [0, 0, -1], facingMin: 0.1 }],
};

/** Shorts: skin below `waistY` and no further than `leg` metres down each thigh. `blend` softens the stored edge. */
export const SHORTS = { waistY: 1.03, leg: 0.2, blend: 0.03 };
