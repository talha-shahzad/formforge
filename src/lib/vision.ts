import { ImageManipulator, SaveFormat, type ImageManipulatorContext, type ImageRef } from 'expo-image-manipulator';
import { SCAN_CLASSES, SCAN_DIM } from '@/data/generated-scan-classes';
import { SCAN_FAMILIES } from '@/data/scan-families';
import { classify as score, groupMatches, type Candidate, type ClassEmbedding, type ReferenceEmbedding } from './scan-score';

export type { Candidate, ClassEmbedding, Match, ReferenceEmbedding } from './scan-score';

/* ---------- What a photo is compared against ---------- */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64 to bytes, without relying on a global the JS engine may not have. */
function bytes(b64: string): Uint8Array {
  const clean = b64.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let acc = 0;
  let n = 0;
  for (let i = 0; i < clean.length; i++) {
    acc = (acc << 6) | B64.indexOf(clean[i]);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[n++] = (acc >> bits) & 0xff;
    }
  }
  return out;
}

let classCache: ClassEmbedding[] | null = null;

/**
 * One embedding per machine plus the "not a machine" classes. They ship with the app (see
 * scripts/build-scan-classes.mjs), so this only decodes them, once, on the first scan.
 */
export function getClassEmbeddings(): ClassEmbedding[] {
  if (!classCache) {
    classCache = SCAN_CLASSES.map((c) => {
      const raw = bytes(c.b64);
      // Copy into an aligned buffer: the values are little-endian float32, as phones are.
      const vec = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + SCAN_DIM * 4));
      return { id: c.id, isNegative: c.id.startsWith('neg:'), vec };
    });
  }
  return classCache;
}

export type Reading = {
  /** Machines the photo could be, likeliest first. Look-alike stations are scored as one. */
  candidates: Candidate[];
  /** How likely the photo shows no machine at all. */
  negativeProb: number;
};

/** What one photo shows. Reference photos the user taught count for their machine. */
export function classify(imageVec: number[], refs: ReferenceEmbedding[] = []): Reading {
  const { matches, negativeProb } = score(imageVec, getClassEmbeddings(), refs);
  return { candidates: groupMatches(matches, SCAN_FAMILIES), negativeProb };
}

/** Below this the best answer is a guess, and the app says so and asks instead of telling. */
export const SURE = 0.5;

export const isUnsure = (r: Reading) => r.negativeProb > 0.45 || (r.candidates[0]?.score ?? 0) < SURE;

/* ---------- Image preparation ---------- */

async function render(uri: string | ImageRef, build: (c: ImageManipulatorContext) => ImageManipulatorContext, quality = 0.8) {
  const ctx = build(ImageManipulator.manipulate(uri));
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
  return { dataUrl: `data:image/jpeg;base64,${out.base64}`, width: out.width, height: out.height, uri: out.uri };
}

/** The largest centred square of a frame. */
const square = (w: number, h: number) => {
  const side = Math.min(w, h);
  return { originX: Math.round((w - side) / 2), originY: Math.round((h - side) / 2), width: side, height: side };
};

/**
 * A photo as the model wants it: the centred square, 320 px a side, as a JPEG data URL. Tested
 * against squeezing the whole frame into a square and against padding it, the centred square
 * recognised the most machines, so frame the machine in the middle of the shot.
 */
export async function prepareForClip(uri: string, side = 320) {
  const master = await ImageManipulator.manipulate(uri, { maxWidth: 1600, maxHeight: 1600 }).renderAsync();
  return render(master, (c) => c.crop(square(master.width, master.height)).resize({ width: side }));
}

export type Tile = { dataUrl: string; rect: { x: number; y: number; w: number; h: number }; label: string };

/**
 * Cut a gym-floor photo into overlapping crops: the whole frame and a 2x2 grid. Each crop is
 * classified on its own so several machines in one photo can be found. Five crops, not more:
 * the model takes seconds per crop on a phone, and a second photo from another corner finds more
 * than a finer grid of the first.
 */
export async function makeTiles(uri: string): Promise<{ tiles: Tile[]; width: number; height: number; preview: string }> {
  const master = await ImageManipulator.manipulate(uri, { maxWidth: 1200, maxHeight: 1200 }).renderAsync();
  const W = master.width;
  const H = master.height;
  const landscape = W >= H;

  const rects: { x: number; y: number; w: number; h: number; label: string }[] = [{ x: 0, y: 0, w: W, h: H, label: 'Full frame' }];
  const grid = (cols: number, rows: number) => {
    const tw = W / cols;
    const th = H / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // 15% overlap on each side, clamped to the frame.
        const x0 = Math.max(0, c * tw - tw * 0.15);
        const y0 = Math.max(0, r * th - th * 0.15);
        const x1 = Math.min(W, (c + 1) * tw + tw * 0.15);
        const y1 = Math.min(H, (r + 1) * th + th * 0.15);
        rects.push({ x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0), label: `${cols}x${rows} tile ${r * cols + c + 1}` });
      }
    }
  };
  grid(2, 2);

  const previewRes = await render(master, (c) => c.resize(landscape ? { width: 900 } : { height: 900 }), 0.7);

  const tiles: Tile[] = [];
  for (const r of rects) {
    // Each tile goes to the model as its own centred square, like a single photo does.
    const sq = square(r.w, r.h);
    const out = await render(master, (c) => c.crop({ originX: r.x + sq.originX, originY: r.y + sq.originY, width: sq.width, height: sq.height }).resize({ width: 256 }), 0.75);
    tiles.push({ dataUrl: out.dataUrl, rect: { x: r.x, y: r.y, w: r.w, h: r.h }, label: r.label });
  }
  return { tiles, width: W, height: H, preview: previewRes.uri };
}

export type Detection = {
  machineId: string;
  confidence: number;
  tileLabels: string[];
  rect: Tile['rect'];
  /** Stations that look the same in a photo, for the user to swap to if the scan named the wrong one. */
  alike: string[];
};

/**
 * Aggregate per-tile readings into a list of machines that appear in the photo. A machine counts
 * when a tile is confident about it: clearly ahead of the runner-up, and not mostly "background".
 * A group that is one object under several names (a cable tower) adds every name.
 */
export function aggregateScan(tiles: Tile[], readings: Reading[], threshold = SURE): Detection[] {
  const found = new Map<string, Detection>();
  readings.forEach((res, i) => {
    if (res.negativeProb > 0.55) return;
    const top = res.candidates[0];
    const second = res.candidates[1];
    if (!top || top.score < threshold) return;
    // Require a margin over the runner-up so ambiguous tiles do not vote.
    if (second && top.score - second.score < 0.1) return;
    const ids = top.sameObject ? [top.machineId, ...top.alike] : [top.machineId];
    for (const id of ids) {
      const existing = found.get(id);
      if (!existing || existing.confidence < top.score) {
        found.set(id, {
          machineId: id,
          confidence: top.score,
          tileLabels: [...(existing?.tileLabels ?? []), tiles[i].label],
          rect: tiles[i].rect,
          alike: top.sameObject ? [] : top.alike,
        });
      } else {
        existing.tileLabels.push(tiles[i].label);
      }
    }
  });
  return [...found.values()].sort((a, b) => b.confidence - a.confidence);
}
