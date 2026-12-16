/**
 * Builds the 3D figure's body: src/data/generated-mannequin.ts.
 *
 *   node scripts/build-mannequin.mjs
 *
 * Source: the MakeHuman base mesh, its body-shape targets, skeleton and skin weights (all CC0, see
 * scripts/makehuman/README.md). This script
 *   1. shapes the base mesh into a muscular adult male,
 *   2. closes the hands into a grip,
 *   3. fits the limbs to the proportions the movements in src/data/motions.ts were written for
 *      (BODY in src/components/form3d/kinematics.ts),
 *   4. reduces MakeHuman's 163 bones to the 26 the app poses, at most four per vertex,
 *   5. marks where each muscle lies on the skin (MUSCLE_AREAS in ./mannequin-muscles.mjs),
 * and writes it all as packed binary the app decodes on first use.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MUSCLE_AREAS, SHORTS } from './mannequin-muscles.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, 'makehuman');
const OUT = path.join(HERE, '..', 'src', 'data', 'generated-mannequin.ts');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

/** Must match BODY in src/components/form3d/kinematics.ts. */
const BODY = { pelvisY: 0.95, chestY: 0.22, shoulderX: 0.2, shoulderY: 0.27, upperArm: 0.29, forearm: 0.25, palm: 0.07, hipX: 0.095, thigh: 0.43, shin: 0.42, sole: 0.09 };

/* ---------- small vector helpers (plain arrays) ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const perp = (a, to) => norm(sub(a, mul(to, dot(a, to))));
/** Rotates v about a unit axis through `at`. */
function rotateAbout(v, at, axis, angle) {
  const p = sub(v, at);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const r = add(add(mul(p, c), mul(cross(axis, p), s)), mul(axis, dot(axis, p) * (1 - c)));
  return add(r, at);
}
/** Unit quaternion [x, y, z, w] of the rotation whose columns are the given orthonormal axes. */
function quatFromBasis(ex, ey, ez) {
  const m00 = ex[0], m10 = ex[1], m20 = ex[2], m01 = ey[0], m11 = ey[1], m21 = ey[2], m02 = ez[0], m12 = ez[1], m22 = ez[2];
  const tr = m00 + m11 + m22;
  let q;
  if (tr > 0) {
    const s = 0.5 / Math.sqrt(tr + 1);
    q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
  }
  const l = Math.hypot(...q);
  return q.map((x) => x / l);
}
/** Applies the inverse of a basis: world vector to the basis' own coordinates. */
const toLocal = (v, basis) => [dot(v, basis[0]), dot(v, basis[1]), dot(v, basis[2])];

/* ---------- 1. mesh and body shape ---------- */
const V = [];
const quads = [];
{
  let group = '';
  const keep = new Set(['body', 'helper-l-eye', 'helper-r-eye']);
  for (const l of read('base.obj').split('\n')) {
    if (l.startsWith('v ')) V.push(l.split(/\s+/).slice(1, 4).map(Number));
    else if (l.startsWith('g ')) group = l.slice(2).trim();
    else if (l.startsWith('f ') && keep.has(group)) quads.push(l.split(/\s+/).slice(1).filter(Boolean).map((t) => parseInt(t, 10) - 1));
  }
}
function applyTarget(file, k) {
  for (const l of read(file).split('\n')) {
    if (!l || l.startsWith('#')) continue;
    const p = l.trim().split(/\s+/);
    if (p.length < 4) continue;
    const v = V[+p[0]];
    v[0] += k * +p[1];
    v[1] += k * +p[2];
    v[2] += k * +p[3];
  }
}
applyTarget('caucasian-male-young.target', 1);
applyTarget('universal-male-young-maxmuscle-averageweight.target', 1);
applyTarget('male-young-maxmuscle-averageweight-idealproportions.target', 0.6);

// Decimetres with the origin near the pelvis, to metres with the floor at y = 0.
let floor = Infinity;
for (const q of quads) for (const i of q) floor = Math.min(floor, V[i][1]);
for (const v of V) {
  v[0] *= 0.1;
  v[1] = (v[1] - floor) * 0.1;
  v[2] *= 0.1;
}

const skel = JSON.parse(read('default.mhskel'));
const joint = (name) => {
  const idx = skel.joints[name];
  let s = [0, 0, 0];
  for (const i of idx) s = add(s, V[i]);
  return mul(s, 1 / idx.length);
};
const head = (bone) => joint(skel.bones[bone].head);
const tail = (bone) => joint(skel.bones[bone].tail);

/** MakeHuman weights as vertex -> [[bone, weight], ...]. */
const mhWeights = new Map();
{
  const w = JSON.parse(read('default_weights.mhw')).weights;
  for (const [bone, list] of Object.entries(w)) {
    for (const [v, x] of list) {
      if (!mhWeights.has(v)) mhWeights.set(v, []);
      mhWeights.get(v).push([bone, x]);
    }
  }
}

/* ---------- 2. close the hands into a grip ---------- */
// MakeHuman calls the figure's left side L; it stands at +X. The app's `side` is the sign of X.
const SIDES = [
  { s: -1, mh: 'R' },
  { s: 1, mh: 'L' },
];
/** Degrees each finger joint closes, knuckle first. Enough to wrap a 3 cm bar. */
const CURL = { 2: [62, 78, 42], 3: [66, 82, 44], 4: [68, 84, 46], 5: [70, 82, 46] };
const hands = {};
for (const { s, mh } of SIDES) {
  const wrist = head(`wrist.${mh}`);
  const index = head(`finger2-1.${mh}`);
  const pinky = head(`finger5-1.${mh}`);
  const middle = head(`finger3-1.${mh}`);
  let palm = norm(cross(sub(index, wrist), sub(pinky, wrist)));
  if (palm[0] * s > 0) palm = mul(palm, -1); // the palm faces the body in this pose
  const along = norm(sub(middle, wrist));

  /** Per MakeHuman bone: the chain of rotations [pivot, axis, angle] to apply, outermost last. */
  const chains = {};
  const bend = (bones, angles, axisOf) => {
    const applied = [];
    bones.forEach((b, i) => {
      let pivot = head(b);
      let dir = norm(sub(tail(b), pivot));
      for (const [p, a, t] of applied) {
        pivot = rotateAbout(pivot, p, a, t);
        dir = rotateAbout(dir, [0, 0, 0], a, t);
      }
      const axis = axisOf(dir, i);
      applied.push([pivot, axis, (angles[i] * Math.PI) / 180]);
      chains[b] = applied.slice();
    });
  };
  for (const f of [2, 3, 4, 5]) {
    bend([1, 2, 3].map((k) => `finger${f}-${k}.${mh}`), CURL[f], (dir) => norm(cross(palm, dir)));
  }
  // Thumb: swing it under the palm to oppose the fingers, then close its two joints.
  const knuckles = norm(sub(index, pinky));
  bend(
    [1, 2, 3].map((k) => `finger1-${k}.${mh}`),
    [48, 20, 38],
    (dir, i) => (i === 0 ? mul(along, -s) : norm(cross(dir, knuckles)))
  );
  // Make sure every joint closes towards the palm, not away from it.
  for (const b of Object.keys(chains)) {
    const chain = chains[b];
    const last = chain[chain.length - 1];
    const tip = tail(b);
    let before = tip;
    for (const step of chain.slice(0, -1)) before = rotateAbout(before, ...step);
    const after = rotateAbout(before, ...last);
    const towards = b.startsWith('finger1-1') ? palm : palm;
    if (dot(sub(after, before), towards) < 0) last[2] = -last[2];
  }
  // Rebuild the chains with the corrected signs (pivots further out depend on the ones before).
  const fixed = {};
  for (const f of [1, 2, 3, 4, 5]) {
    const applied = [];
    for (const k of [1, 2, 3]) {
      const b = `finger${f}-${k}.${mh}`;
      const own = chains[b][chains[b].length - 1];
      let pivot = head(b);
      for (const step of applied) pivot = rotateAbout(pivot, ...step);
      applied.push([pivot, own[1], own[2]]);
      fixed[b] = applied.slice();
    }
  }
  hands[mh] = { wrist, palm, along, knuckles, fixed, index, pinky, middle };
}
{
  const moved = V.map((v) => v);
  for (const [vi, list] of mhWeights) {
    let any = false;
    for (const [b] of list) if (/^finger/.test(b)) any = true;
    if (!any) continue;
    let out = [0, 0, 0];
    let total = 0;
    for (const [b, w] of list) {
      const side = b.endsWith('.L') ? 'L' : 'R';
      let p = V[vi];
      const chain = hands[side]?.fixed[b];
      if (chain) for (const step of chain) p = rotateAbout(p, ...step);
      out = add(out, mul(p, w));
      total += w;
    }
    moved[vi] = mul(out, 1 / total);
  }
  for (let i = 0; i < V.length; i++) V[i] = moved[i];
}

/* ---------- 3. the app's bones ---------- */
const BONES = ['torso', 'spineA', 'spineB', 'chest', 'neck', 'head'];
for (const side of ['L', 'R']) for (const b of ['clav', 'upperArmA', 'upperArmB', 'forearmA', 'forearmB', 'hand', 'thighA', 'thighB', 'shin', 'foot']) BONES.push(b + side);
const boneIndex = Object.fromEntries(BONES.map((b, i) => [b, i]));
/** App side letter: L is the app's i = 0, at -X. */
const appSide = (mh) => (mh === 'L' ? 'R' : 'L');

function boneFor(mhBone) {
  const m = /\.(L|R)$/.exec(mhBone);
  const S = m ? appSide(m[1]) : '';
  const b = mhBone.replace(/\.(L|R)$/, '');
  if (b === 'root' || b === 'pelvis' || b === 'spine05') return 'torso';
  if (b === 'spine04') return 'spineA';
  if (b === 'spine03') return 'spineB';
  if (b === 'spine02' || b === 'spine01' || b === 'breast') return 'chest';
  if (/^neck/.test(b)) return 'neck';
  if (b === 'clavicle' || b === 'shoulder01') return 'clav' + S;
  if (b === 'upperarm01') return 'upperArmA' + S;
  if (b === 'upperarm02') return 'upperArmB' + S;
  if (b === 'lowerarm01') return 'forearmA' + S;
  if (b === 'lowerarm02') return 'forearmB' + S;
  if (b === 'wrist' || /^metacarpal|^finger/.test(b)) return 'hand' + S;
  if (b === 'upperleg01') return 'thighA' + S;
  if (b === 'upperleg02') return 'thighB' + S;
  if (/^lowerleg/.test(b)) return 'shin' + S;
  if (b === 'foot' || /^toe/.test(b)) return 'foot' + S;
  return 'head'; // face, jaw, eyes, tongue
}

/* ---------- 4. fit the limbs to the app's proportions ---------- */
const hipC = mul(add(head('upperleg01.L'), head('upperleg01.R')), 0.5);
const shoulderMesh = head('upperarm01.L');
const zMid = (hipC[2] + shoulderMesh[2]) / 2;
const trunkScale = (BODY.chestY + BODY.shoulderY) / (shoulderMesh[1] - hipC[1]);
const trunkFrom = [0, hipC[1], zMid];
const trunkTo = [0, BODY.pelvisY, 0];
const trunk = (p) => [p[0] - trunkFrom[0] + trunkTo[0], (p[1] - trunkFrom[1]) * trunkScale + trunkTo[1], p[2] - trunkFrom[2] + trunkTo[2]];

/** Per app bone: an affine map x -> to + M (x - from), with M stretching along `dir` by `k`. */
const fit = {};
const stretch = (from, to, dir, k) => ({ from, to, dir, k });
const applyFit = (f, p) => {
  if (f.trunk) return trunk(p);
  const d = sub(p, f.from);
  const out = f.dir ? add(d, mul(f.dir, dot(d, f.dir) * (f.k - 1))) : d;
  return add(out, f.to);
};
for (const b of ['torso', 'spineA', 'spineB', 'chest']) fit[b] = { trunk: true };
{
  const neck = head('neck01');
  fit.neck = fit.head = stretch(neck, trunk(neck), null, 1);
}

/** Bind data per app bone: pivot (after fitting) and the orientation of its canonical frame. */
const bind = {};
const identity = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const chestPivot = [0, BODY.pelvisY + BODY.chestY, 0];
bind.torso = { pivot: trunkTo, basis: identity };
bind.spineA = { pivot: chestPivot, basis: identity };
bind.spineB = { pivot: chestPivot, basis: identity };
bind.chest = { pivot: chestPivot, basis: identity };
bind.neck = { pivot: trunk(head('neck01')), basis: identity, parent: 'chest' };
bind.head = { pivot: add(trunk(head('neck01')), sub(head('neck03'), head('neck01'))), basis: identity, parent: 'chest' };

const grips = {};
for (const { s, mh } of SIDES) {
  const A = appSide(mh);
  // Arm
  const S0 = head(`upperarm01.${mh}`);
  const E0 = head(`lowerarm01.${mh}`);
  const W0 = head(`wrist.${mh}`);
  const dU = norm(sub(E0, S0));
  const dF = norm(sub(W0, E0));
  const hinge = norm(cross(dF, dU)); // canonical X: the axis the elbow folds about
  const S1 = [s * BODY.shoulderX, BODY.pelvisY + BODY.chestY + BODY.shoulderY, 0];
  const E1 = add(S1, mul(dU, BODY.upperArm));
  const W1 = add(E1, mul(dF, BODY.forearm));
  fit['clav' + A] = { trunk: true };
  fit['upperArmA' + A] = fit['upperArmB' + A] = stretch(S0, S1, dU, BODY.upperArm / len(sub(E0, S0)));
  fit['forearmA' + A] = fit['forearmB' + A] = stretch(E0, E1, dF, BODY.forearm / len(sub(W0, E0)));
  fit['hand' + A] = stretch(W0, W1, null, 1);
  const armBasis = (d) => {
    const ey = mul(d, -1);
    const ex = perp(hinge, ey);
    return [ex, ey, cross(ex, ey)];
  };
  bind['clav' + A] = { pivot: trunk(head(`clavicle.${mh}`)), basis: identity, parent: 'chest' };
  bind['upperArmA' + A] = bind['upperArmB' + A] = { pivot: S1, basis: armBasis(dU), axis: dU };
  bind['forearmA' + A] = bind['forearmB' + A] = { pivot: E1, basis: armBasis(dF), axis: dF };

  // Hand: fingers along -Y, palm normal along +Z of its own frame.
  const h = hands[mh];
  const a = perp(h.along, h.palm);
  const ey = mul(a, -1);
  const ez = h.palm;
  const ex = cross(ey, ez);
  // Where a bar sits in the closed hand: under the knuckles, a little into the palm.
  const knuckleMid = mul(add(h.index, h.pinky), 0.5);
  const gripMesh = add(add(h.wrist, mul(a, dot(sub(knuckleMid, h.wrist), a) * 0.86)), mul(h.palm, 0.024));
  const gripAt = add(W1, sub(gripMesh, W0));
  bind['hand' + A] = { pivot: gripAt, basis: [ex, ey, ez] };
  grips[A] = { wrist: W1, grip: gripAt };

  // Leg
  const H0 = head(`upperleg01.${mh}`);
  const K0 = head(`lowerleg01.${mh}`);
  const A0 = head(`foot.${mh}`);
  const F0 = [A0[0], BODY.sole, A0[2]]; // the foot turns about a point one sole-height above the floor
  const dT = norm(sub(K0, H0));
  const dS = norm(sub(F0, K0));
  const H1 = [s * BODY.hipX, BODY.pelvisY, 0];
  const K1 = add(H1, mul(dT, BODY.thigh));
  const F1 = add(K1, mul(dS, BODY.shin));
  fit['thighA' + A] = fit['thighB' + A] = stretch(H0, H1, dT, BODY.thigh / len(sub(K0, H0)));
  fit['shin' + A] = stretch(K0, K1, dS, BODY.shin / len(sub(F0, K0)));
  fit['foot' + A] = stretch(F0, F1, null, 1);
  const legBasis = (d) => {
    const ey = mul(d, -1);
    const ex = perp([1, 0, 0], ey);
    return [ex, ey, cross(ex, ey)];
  };
  const toes = perp(sub(tail(`foot.${mh}`), A0), [0, 1, 0]);
  bind['thighA' + A] = bind['thighB' + A] = { pivot: H1, basis: legBasis(dT), axis: dT };
  bind['shin' + A] = { pivot: K1, basis: legBasis(dS) };
  bind['foot' + A] = { pivot: F1, basis: [cross([0, 1, 0], toes), [0, 1, 0], toes] };
}

/* ---------- 5. vertices, weights, fitting ---------- */
const used = new Map(); // MakeHuman vertex -> output vertex
const order = [];
for (const q of quads) for (const i of q) if (!used.has(i)) (used.set(i, order.length), order.push(i));
const N = order.length;
if (N > 65535) throw new Error('too many vertices for 16-bit indices');

const pos = new Float32Array(N * 3);
const skinIndex = new Uint8Array(N * 4);
const skinWeight = new Uint8Array(N * 4);
/** Full merged weights per output vertex, as bone index -> weight, for the muscle areas. */
const weightsOf = [];
for (let n = 0; n < N; n++) {
  const vi = order[n];
  const merged = new Map();
  for (const [b, w] of mhWeights.get(vi) ?? [['head', 1]]) {
    const k = boneIndex[boneFor(b)];
    merged.set(k, (merged.get(k) ?? 0) + w);
  }
  const top = [...merged.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
  const total = top.reduce((t, [, w]) => t + w, 0);
  let p = [0, 0, 0];
  const map = new Map();
  for (const [k, w] of top) {
    p = add(p, mul(applyFit(fit[BONES[k]], V[vi]), w / total));
    map.set(k, w / total);
  }
  weightsOf.push(map);
  pos.set(p, n * 3);
  // Weights as bytes that sum to exactly 255.
  const bytes = top.map(([, w]) => Math.round((w / total) * 255));
  bytes[0] += 255 - bytes.reduce((t, x) => t + x, 0);
  top.forEach(([k], j) => {
    skinIndex[n * 4 + j] = k;
    skinWeight[n * 4 + j] = bytes[j];
  });
}

const index = new Uint16Array(quads.length * 6);
quads.forEach((q, f) => {
  const [a, b, c, d] = q.map((i) => used.get(i));
  index.set([a, b, c, a, c, d], f * 6);
});

// Smooth vertex normals, for the muscle areas' "which way does the skin face" test.
const normal = new Float32Array(N * 3);
for (let f = 0; f < index.length; f += 3) {
  const [a, b, c] = [index[f], index[f + 1], index[f + 2]];
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const n = cross(sub(P(b), P(a)), sub(P(c), P(a)));
  for (const i of [a, b, c]) for (let k = 0; k < 3; k++) normal[i * 3 + k] += n[k];
}
for (let n = 0; n < N; n++) {
  const v = norm([normal[n * 3], normal[n * 3 + 1], normal[n * 3 + 2]]);
  normal.set(v, n * 3);
}
// The source mesh may wind its faces either way; make the normals point out of the body.
{
  let out = 0;
  for (let n = 0; n < N; n++) {
    const y = pos[n * 3 + 1];
    if (y < 1.0 || y > 1.4) continue; // the trunk, whose centre line is x = z = 0
    out += normal[n * 3] * pos[n * 3] + normal[n * 3 + 2] * pos[n * 3 + 2];
  }
  if (out < 0) {
    for (let f = 0; f < index.length; f += 3) [index[f + 1], index[f + 2]] = [index[f + 2], index[f + 1]];
    for (let i = 0; i < normal.length; i++) normal[i] = -normal[i];
  }
}

/* ---------- 6. muscle areas and shorts ---------- */
/** The frames muscle areas are written in. Limb frames hang along -Y with +Z to the front. */
const frames = { trunk: { pivot: [0, 0, 0], basis: identity } };
for (const A of ['L', 'R']) {
  frames['upperArm' + A] = bind['upperArmA' + A];
  frames['forearm' + A] = bind['forearmA' + A];
  frames['thigh' + A] = bind['thighA' + A];
  frames['shin' + A] = bind['shin' + A];
}

/**
 * Each area as the shader wants it, for the +X side of the stored pose (the shader mirrors it):
 *   c  centre
 *   m  3x3 matrix, row by row, taking a point relative to the centre into a space where the area is the unit sphere
 *   f  the way the skin must face, and how squarely (-1 = any way)
 */
const muscles = {};
for (const [id, areas] of Object.entries(MUSCLE_AREAS)) {
  muscles[id] = areas.map((area) => {
    const frame = area.frame === 'trunk' ? frames.trunk : frames[area.frame + 'R'];
    const [ex, ey, ez] = frame.basis;
    const world = (v) => add(add(mul(ex, v[0]), mul(ey, v[1])), mul(ez, v[2]));
    const tilt = ((area.tilt ?? 0) * Math.PI) / 180;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    // Rows of (1 / size) * tilt * basis-transposed.
    const rows = [
      mul(add(mul(ex, ct), mul(ey, st)), 1 / area.size[0]),
      mul(add(mul(ex, -st), mul(ey, ct)), 1 / area.size[1]),
      mul(ez, 1 / area.size[2]),
    ];
    const facing = area.facing ? norm(world(area.facing)) : [0, 0, 0];
    return {
      c: add(frame.pivot, world(area.at)).map((x) => +x.toFixed(4)),
      m: rows.flat().map((x) => +x.toFixed(3)),
      f: [...facing.map((x) => +x.toFixed(3)), area.facing ? (area.facingMin ?? 0.1) : -1],
    };
  });
}

// Shorts: from the waist to part-way down each thigh. Stored so 128 is the hem.
const shorts = new Uint8Array(N);
for (let n = 0; n < N; n++) {
  const world = [pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]];
  let m = (SHORTS.waistY - world[1]) / SHORTS.blend;
  for (const A of ['L', 'R']) {
    const f = frames['thigh' + A];
    const side = A === 'L' ? -1 : 1;
    if (world[0] * side < 0) continue;
    const local = toLocal(sub(world, f.pivot), f.basis);
    m = Math.min(m, (local[1] + SHORTS.leg) / SHORTS.blend);
  }
  // Arms and hands hang level with the hips in this pose; they are not shorts.
  let limb = 0;
  for (const [k, w] of weightsOf[n]) if (/Arm|hand|clav|chest|spineB/.test(BONES[k])) limb += w;
  if (limb > 0.5) m = -1;
  shorts[n] = Math.round(Math.min(1, Math.max(0, m * 0.5 + 0.5)) * 255);
}

/* ---------- 7. write ---------- */
const lo = [Infinity, Infinity, Infinity];
const hi = [-Infinity, -Infinity, -Infinity];
for (let n = 0; n < N; n++) for (let k = 0; k < 3; k++) {
  lo[k] = Math.min(lo[k], pos[n * 3 + k]);
  hi[k] = Math.max(hi[k], pos[n * 3 + k]);
}
const packedPos = new Uint16Array(N * 3);
for (let n = 0; n < N; n++) for (let k = 0; k < 3; k++) packedPos[n * 3 + k] = Math.round(((pos[n * 3 + k] - lo[k]) / (hi[k] - lo[k])) * 65535);

const b64 = (typed) => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString('base64');
const r = (x) => +x.toFixed(5);
const boneMeta = BONES.map((name) => {
  const b = bind[name];
  const q = quatFromBasis(...b.basis);
  return { name, pivot: b.pivot.map(r), bind: q.map(r), ...(b.axis ? { axis: b.axis.map(r) } : {}), ...(b.parent ? { parent: b.parent } : {}) };
});

const text = `// GENERATED by scripts/build-mannequin.mjs from the MakeHuman base mesh (CC0). Do not edit.
export const MANNEQUIN = {
  vertices: ${N},
  /** Positions as 16-bit steps between lo and hi, in metres, in the pose the bones' bind data describes. */
  lo: ${JSON.stringify(lo.map(r))},
  hi: ${JSON.stringify(hi.map(r))},
  position: '${b64(packedPos)}',
  index: '${b64(index)}',
  skinIndex: '${b64(skinIndex)}',
  skinWeight: '${b64(skinWeight)}',
  /** 128 is the hem of the shorts; above is cloth. */
  shorts: '${b64(shorts)}',
  /** Per muscle: the ellipsoids that mark it on the +X side of the stored pose. See build-mannequin.mjs. */
  muscles: {
${Object.entries(muscles)
  .map(([id, list]) => `    ${id}: ${JSON.stringify(list)},`)
  .join('\n')}
  },
  /** pivot: where the bone turns, in the stored pose. bind: orientation of its frame there, [x, y, z, w]. */
  bones: ${JSON.stringify(boneMeta).replace(/\},\{/g, '},\n    {').replace('[{', '[\n    {').replace('}]', '},\n  ]')},
} as const;
`;
fs.writeFileSync(OUT, text);
const kb = (s) => (s.length / 1024).toFixed(0) + ' KB';
console.log(`${N} vertices, ${index.length / 3} triangles, ${BONES.length} bones`);
console.log(`trunk stretched ${((trunkScale - 1) * 100).toFixed(1)}% in height; grip centre is ${(len(sub(grips.R.grip, grips.R.wrist)) * 100).toFixed(1)} cm from the wrist`);
console.log(`bounds ${JSON.stringify(lo.map((x) => +x.toFixed(3)))} to ${JSON.stringify(hi.map((x) => +x.toFixed(3)))}`);
console.log(`wrote ${path.relative(process.cwd(), OUT)} (${kb(text)})`);
