/**
 * The 3D figure's body: one skinned mesh posed straight from a solved pose.
 *
 * Plain three.js, no React, so the same code draws in the app and in scripts/preview-3d.mjs.
 * The mesh, its skin weights and the muscle areas come from scripts/build-mannequin.mjs.
 */
import * as THREE from 'three';
import { MANNEQUIN } from '../../data/generated-mannequin';
import type { MuscleId } from '../../data/muscles';
import { decodeBase64 } from '../../lib/base64';
import { BODY, type Solved } from './kinematics';

/** 2 = does most of the work, 1 = assists. */
export type Activation = Partial<Record<MuscleId, 1 | 2>>;

export type MannequinColors = { body: string; shorts: string; primary: string; secondary: string };

type BoneName = (typeof MANNEQUIN.bones)[number]['name'];
const INDEX = Object.fromEntries(MANNEQUIN.bones.map((b, i) => [b.name, i])) as Record<BoneName, number>;

/** One ellipsoid of a muscle, as build-mannequin.mjs writes it. */
type Area = { readonly c: readonly number[]; readonly m: readonly number[]; readonly f: readonly number[] };
const AREAS: Partial<Record<MuscleId, readonly Area[]>> = MANNEQUIN.muscles;

type Shared = {
  position: THREE.BufferAttribute;
  normal: THREE.BufferAttribute;
  index: THREE.BufferAttribute;
  skinIndex: THREE.BufferAttribute;
  skinWeight: THREE.BufferAttribute;
  shorts: THREE.BufferAttribute;
};
let shared: Shared | null = null;

/** Decodes the packed mesh once; every figure after the first reuses it. */
function load(): Shared {
  if (shared) return shared;
  const n = MANNEQUIN.vertices;
  const packed = decodeBase64(MANNEQUIN.position);
  const position = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    const k = i % 3;
    const step = packed[i * 2] | (packed[i * 2 + 1] << 8);
    position[i] = MANNEQUIN.lo[k] + (step / 65535) * (MANNEQUIN.hi[k] - MANNEQUIN.lo[k]);
  }
  const rawIndex = decodeBase64(MANNEQUIN.index);
  const index = new Uint16Array(rawIndex.length / 2);
  for (let i = 0; i < index.length; i++) index[i] = rawIndex[i * 2] | (rawIndex[i * 2 + 1] << 8);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeVertexNormals();

  shared = {
    position: geometry.getAttribute('position') as THREE.BufferAttribute,
    normal: geometry.getAttribute('normal') as THREE.BufferAttribute,
    index: geometry.getIndex()!,
    skinIndex: new THREE.BufferAttribute(decodeBase64(MANNEQUIN.skinIndex), 4),
    skinWeight: new THREE.BufferAttribute(decodeBase64(MANNEQUIN.skinWeight), 4, true),
    shorts: new THREE.BufferAttribute(decodeBase64(MANNEQUIN.shorts), 1, true),
  };
  return shared;
}

/** Most muscle areas one exercise lights at once. Main muscles are listed first, so a longer list loses assisting ones. */
const MAX_AREAS = 20;

type AreaUniforms = {
  uAreaCount: { value: number };
  uAreaM: { value: THREE.Matrix3[] };
  uAreaC: { value: THREE.Vector3[] };
  uAreaF: { value: THREE.Vector4[] };
  uAreaMain: { value: number[] };
};

/**
 * The body's material: a standard lit surface with shorts painted on, and the working muscles drawn per
 * pixel. A muscle area is an ellipsoid fixed in the pose the mesh is stored in, so it stays on the same
 * patch of skin however the body is posed.
 */
function bodyMaterial(c: MannequinColors) {
  const material = new THREE.MeshStandardMaterial({ color: c.body, roughness: 0.46, metalness: 0.04 });
  const areas: AreaUniforms = {
    uAreaCount: { value: 0 },
    uAreaM: { value: Array.from({ length: MAX_AREAS }, () => new THREE.Matrix3()) },
    uAreaC: { value: Array.from({ length: MAX_AREAS }, () => new THREE.Vector3()) },
    uAreaF: { value: Array.from({ length: MAX_AREAS }, () => new THREE.Vector4()) },
    uAreaMain: { value: new Array<number>(MAX_AREAS).fill(0) },
  };
  const uniforms = {
    ...areas,
    uShorts: { value: new THREE.Color(c.shorts) },
    uPrimary: { value: new THREE.Color(c.primary) },
    uSecondary: { value: new THREE.Color(c.secondary) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float shorts;\nvarying float vShorts;\nvarying vec3 vStoredPos;\nvarying vec3 vStoredNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShorts = shorts;\nvStoredPos = position;\nvStoredNormal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uShorts;
        uniform vec3 uPrimary;
        uniform vec3 uSecondary;
        uniform int uAreaCount;
        uniform mat3 uAreaM[${MAX_AREAS}];
        uniform vec3 uAreaC[${MAX_AREAS}];
        uniform vec4 uAreaF[${MAX_AREAS}];
        uniform float uAreaMain[${MAX_AREAS}];
        varying float vShorts;
        varying vec3 vStoredPos;
        varying vec3 vStoredNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float cloth = smoothstep(0.485, 0.515, vShorts);
        // Areas are written for the +X side; fold the other side onto it.
        float flip = vStoredPos.x < 0.0 ? -1.0 : 1.0;
        vec3 sp = vec3(abs(vStoredPos.x), vStoredPos.yz);
        vec3 sn = normalize(vec3(vStoredNormal.x * flip, vStoredNormal.yz));
        float mainLit = 0.0;
        float assistLit = 0.0;
        for (int i = 0; i < ${MAX_AREAS}; i++) {
          if (i >= uAreaCount) break;
          vec3 q = uAreaM[i] * (sp - uAreaC[i]);
          float inside = 1.0 - dot(q, q);
          if (inside <= 0.0) continue;
          float lit = smoothstep(0.0, 0.14, inside) * smoothstep(uAreaF[i].w - 0.18, uAreaF[i].w + 0.18, dot(sn, uAreaF[i].xyz));
          if (uAreaMain[i] > 0.5) mainLit = max(mainLit, lit);
          else assistLit = max(assistLit, lit);
        }
        assistLit *= 1.0 - mainLit;
        diffuseColor.rgb = mix(diffuseColor.rgb, uShorts, cloth);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSecondary, assistLit * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, uPrimary, mainLit * 0.94);`
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.92, cloth * (1.0 - max(mainLit, assistLit)));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uPrimary * mainLit * 0.2 + uSecondary * assistLit * 0.12;');
  };
  return { material, areas };
}

const X = new THREE.Vector3(1, 0, 0);
const UNIT = new THREE.Vector3(1, 1, 1);
const IDENTITY = new THREE.Quaternion();

/** The part of rotation q that turns about `axis`. */
function twistOf(q: THREE.Quaternion, axis: THREE.Vector3, out: THREE.Quaternion) {
  const d = q.x * axis.x + q.y * axis.y + q.z * axis.z;
  out.set(axis.x * d, axis.y * d, axis.z * d, q.w);
  if (out.lengthSq() < 1e-10) return out.identity();
  if (out.w < 0) out.set(-out.x, -out.y, -out.z, -out.w);
  return out.normalize();
}

export type Mannequin = {
  object: THREE.Group;
  /** Moves the body to a solved pose. */
  pose(s: Solved): void;
  /** Lights up the working muscles. */
  setActivation(activation: Activation, show: boolean): void;
  dispose(): void;
};

export function createMannequin(colors: MannequinColors): Mannequin {
  const data = load();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', data.position);
  geometry.setAttribute('normal', data.normal);
  geometry.setAttribute('skinIndex', data.skinIndex);
  geometry.setAttribute('skinWeight', data.skinWeight);
  geometry.setAttribute('shorts', data.shorts);
  geometry.setIndex(data.index);

  const { material, areas } = bodyMaterial(colors);
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.frustumCulled = false;

  const object = new THREE.Group();
  const bones = MANNEQUIN.bones.map((b) => {
    const bone = new THREE.Bone();
    bone.name = b.name;
    bone.matrixAutoUpdate = false;
    object.add(bone);
    return bone;
  });
  object.add(mesh);
  // The bones are given finished "from stored pose to current pose" transforms, so nothing is left to invert.
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());

  const info = MANNEQUIN.bones.map((b) => ({
    pivot: new THREE.Vector3(...b.pivot),
    bindInv: new THREE.Quaternion(...b.bind).invert(),
    axis: 'axis' in b ? new THREE.Vector3(...b.axis) : null,
    // Where the bone ended up this frame.
    rot: new THREE.Quaternion(),
    pos: new THREE.Vector3(),
  }));

  const v = new THREE.Vector3();
  const at = new THREE.Vector3();
  const place = (name: BoneName, rot: THREE.Quaternion, where: THREE.Vector3) => {
    const i = INDEX[name];
    const b = info[i];
    b.rot.copy(rot);
    b.pos.copy(where).sub(v.copy(b.pivot).applyQuaternion(rot));
    bones[i].matrix.compose(b.pos, rot, UNIT);
    bones[i].matrixWorldNeedsUpdate = true;
  };
  /** Places a bone so its pivot stays where its parent bone carries it. */
  const attach = (name: BoneName, rot: THREE.Quaternion, parent: BoneName) => {
    const p = info[INDEX[parent]];
    at.copy(info[INDEX[name]].pivot).applyQuaternion(p.rot).add(p.pos);
    place(name, rot, at);
  };

  const chest0 = new THREE.Vector3();
  const hip = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const qUpper = new THREE.Quaternion();
  const qFore = new THREE.Quaternion();
  const qHand = new THREE.Quaternion();
  const rel = new THREE.Quaternion();
  const twist = new THREE.Quaternion();
  const inv = new THREE.Quaternion();
  const bend = new THREE.Quaternion();

  /** rot = parent * (rel with its twist about `axis` removed), for the half of a limb next to its joint. */
  const swingFrom = (parent: THREE.Quaternion, full: THREE.Quaternion, axis: THREE.Vector3, out: THREE.Quaternion) => {
    rel.copy(inv.copy(parent).invert()).multiply(full);
    twistOf(rel, axis, twist);
    return out.copy(parent).multiply(rel).multiply(twist.invert());
  };

  function pose(s: Solved) {
    const qTorso = s.frame.torso;
    const qChest = s.frame.chest;
    chest0.set(0, BODY.chestY, 0).applyQuaternion(qTorso).add(s.root);
    place('torso', qTorso, s.root);
    place('spineA', q.copy(qTorso).slerp(qChest, 0.35), chest0);
    place('spineB', q.copy(qTorso).slerp(qChest, 0.7), chest0);
    place('chest', qChest, chest0);
    attach('neck', q.copy(qChest).multiply(bend.setFromAxisAngle(X, s.head * 0.5)), 'chest');
    attach('head', q.copy(qChest).multiply(bend.setFromAxisAngle(X, s.head)), 'neck');

    for (let i = 0; i < 2; i++) {
      const L = i ? 'R' : 'L';
      attach(`clav${L}`, qChest, 'chest');

      // Arm. The half of the upper arm by the shoulder swings without twisting, so the shoulder keeps its shape.
      const upper = info[INDEX[`upperArmB${L}`]];
      const shoulder = s.at[`shoulder${L}`];
      const elbow = s.at[`elbow${L}`];
      qUpper.copy(qChest).multiply(s.arm[i]);
      qFore.copy(qUpper).multiply(bend.setFromAxisAngle(X, -s.elbow[i]));
      q.copy(qUpper).multiply(upper.bindInv);
      place(`upperArmB${L}`, q, shoulder);
      place(`upperArmA${L}`, swingFrom(qChest, q, upper.axis!, q2), shoulder);
      const fore = info[INDEX[`forearmA${L}`]];
      q.copy(qFore).multiply(fore.bindInv);
      place(`forearmA${L}`, q, elbow);

      qHand.copy(s.hand[i]).multiply(info[INDEX[`hand${L}`]].bindInv);
      place(`hand${L}`, qHand, s.at[`hand${L}`]);
      // The wrist end of the forearm turns most of the way with the hand.
      rel.copy(inv.copy(q).invert()).multiply(qHand);
      twistOf(rel, fore.axis!, twist);
      place(`forearmB${L}`, q2.copy(q).multiply(twist.slerp(IDENTITY, 0.25)), elbow);

      // Leg
      const thigh = info[INDEX[`thighB${L}`]];
      hip.set((i ? 1 : -1) * BODY.hipX, 0, 0).add(s.root);
      q.copy(s.leg[i]).multiply(thigh.bindInv);
      place(`thighB${L}`, q, hip);
      place(`thighA${L}`, swingFrom(qTorso, q, thigh.axis!, q2), hip);
      qUpper.copy(s.leg[i]).multiply(bend.setFromAxisAngle(X, s.knee[i]));
      place(`shin${L}`, q.copy(qUpper).multiply(info[INDEX[`shin${L}`]].bindInv), s.at[`knee${L}`]);
      place(`foot${L}`, q.copy(s.foot[i]).multiply(info[INDEX[`foot${L}`]].bindInv), s.at[`ankle${L}`]);
    }
  }

  function setActivation(activation: Activation, show: boolean) {
    let n = 0;
    if (show) {
      const ids = (Object.keys(activation) as MuscleId[]).sort((x, y) => (activation[y] ?? 0) - (activation[x] ?? 0));
      for (const id of ids) {
        for (const area of AREAS[id] ?? []) {
          if (n >= MAX_AREAS) break;
          const m = area.m;
          areas.uAreaM.value[n].set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]);
          areas.uAreaC.value[n].set(area.c[0], area.c[1], area.c[2]);
          areas.uAreaF.value[n].set(area.f[0], area.f[1], area.f[2], area.f[3]);
          areas.uAreaMain.value[n] = activation[id] === 2 ? 1 : 0;
          n++;
        }
      }
    }
    areas.uAreaCount.value = n;
  }

  return {
    object,
    pose,
    setActivation,
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.skeleton.dispose();
    },
  };
}
