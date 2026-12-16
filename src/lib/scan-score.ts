/**
 * Scoring for photo recognition. Pure arithmetic with no app imports, so the same file is run on
 * a PC against a folder of labelled photos (see "Photo recognition" in the README).
 */

export type ClassEmbedding = { id: string; isNegative: boolean; vec: ArrayLike<number> };
export type ReferenceEmbedding = { machineId: string; embedding: ArrayLike<number> };
export type Match = { machineId: string; score: number };

/** A machine with the stations that look the same in a photo, scored together. */
export type Candidate = {
  /** The likeliest machine of the group. */
  machineId: string;
  /** Probability of the whole group. */
  score: number;
  /** The rest of the group, likeliest first. */
  alike: string[];
  /** True when every member is the same physical object (a cable tower). */
  sameObject: boolean;
};

export type Family = { ids: string[]; sameObject?: boolean };

/** The model's own scale between a photo and a text, as it was trained. */
const TEXT_SCALE = 100;

/**
 * How much a photo the user taught counts. Two photos of the same machine score about 0.78 to
 * 0.94 against each other; two different machines in the same gym about 0.60 to 0.84, because
 * the room they share looks alike. So a reference only starts to count above `floor`, counts
 * fully at `full`, and then outweighs what the text comparison says.
 */
const REFERENCE = { floor: 0.78, full: 0.92, boost: 10 };

export function dot(a: ArrayLike<number>, b: ArrayLike<number>) {
  let s = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}

function softmax(logits: number[]) {
  const m = Math.max(...logits);
  const ex = logits.map((l) => Math.exp(l - m));
  const s = ex.reduce((a, b) => a + b, 0);
  return ex.map((e) => e / s);
}

/**
 * Compares one photo with every machine. Each machine's score starts from how well the photo
 * matches its description. A reference photo the user taught for a machine adds to that
 * machine's score, by how closely the new photo matches it.
 */
export function classify(imageVec: ArrayLike<number>, classes: ClassEmbedding[], refs: ReferenceEmbedding[] = []): { matches: Match[]; negativeProb: number } {
  const best = new Map<string, number>();
  for (const r of refs) {
    // References saved by an earlier model have another length and cannot be compared.
    if (r.embedding.length !== imageVec.length) continue;
    const s = dot(imageVec, r.embedding);
    if ((best.get(r.machineId) ?? -1) < s) best.set(r.machineId, s);
  }
  const logits = classes.map((c) => {
    const text = TEXT_SCALE * dot(imageVec, c.vec);
    const seen = c.isNegative ? undefined : best.get(c.id);
    if (seen == null) return text;
    const evidence = Math.min(1, Math.max(0, (seen - REFERENCE.floor) / (REFERENCE.full - REFERENCE.floor)));
    return text + REFERENCE.boost * evidence;
  });
  const probs = softmax(logits);
  const matches: Match[] = [];
  let negativeProb = 0;
  classes.forEach((c, i) => {
    if (c.isNegative) negativeProb += probs[i];
    else matches.push({ machineId: c.id, score: probs[i] });
  });
  matches.sort((a, b) => b.score - a.score);
  return { matches, negativeProb };
}

/** Adds up machines that look alike, so their shared probability is not split between them. */
export function groupMatches(matches: Match[], families: Family[]): Candidate[] {
  const familyOf = new Map<string, Family>();
  for (const f of families) for (const id of f.ids) familyOf.set(id, f);
  const groups = new Map<Family | string, Candidate>();
  // Matches arrive likeliest first, so the first member seen leads its group.
  for (const m of matches) {
    const key = familyOf.get(m.machineId) ?? m.machineId;
    const g = groups.get(key);
    if (!g) groups.set(key, { machineId: m.machineId, score: m.score, alike: [], sameObject: typeof key !== 'string' && !!key.sameObject });
    else {
      g.score += m.score;
      g.alike.push(m.machineId);
    }
  }
  return [...groups.values()].sort((a, b) => b.score - a.score);
}
