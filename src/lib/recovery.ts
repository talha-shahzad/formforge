import { musclesOf } from '@/data/catalog';
import { MACHINE_BY_ID } from '@/data/machines';
import { MUSCLE_LIST, MUSCLES, type MuscleId } from '@/data/muscles';
import type { SetRow } from './db';

export type MuscleState = {
  id: MuscleId;
  name: string;
  /** 0 = fully fresh. ~1 = trained recently, still a bit sore. 2+ = fatigued, let it rest. */
  fatigue: number;
  status: 'fresh' | 'recovering' | 'fatigued';
  /** Hours until the muscle drops back under the "fresh" line (0 when already fresh). */
  readyInHours: number;
  lastTrained: number | null;
};

const FRESH_LINE = 0.6;
const FATIGUED_LINE = 1.6;

/** How much one set loads a muscle. Hard sets near failure count more; very short sets less. */
function setLoad(s: SetRow) {
  const repFactor = Math.min(1.4, Math.max(0.5, s.reps / 10));
  const rpeFactor = s.rpe == null ? 1 : Math.min(1.3, Math.max(0.5, (s.rpe - 4) / 4));
  // Scaled so a typical hard 4-set session lands around 2.5 on its primary muscles.
  return 0.6 * repFactor * rpeFactor;
}

/**
 * Exponential-decay fatigue model. Each set deposits load on the main muscles of the exercise it was for
 * (full weight) and its assisting muscles (half weight); the deposit decays with a per-muscle half-life.
 */
export function computeRecovery(sets: SetRow[], now = Date.now()): MuscleState[] {
  const fatigue = new Map<MuscleId, number>();
  const last = new Map<MuscleId, number>();
  for (const m of MUSCLE_LIST) fatigue.set(m.id, 0);

  for (const s of sets) {
    if (!MACHINE_BY_ID[s.machine_id]) continue;
    const worked = musclesOf(s.machine_id, s.variation_id);
    const hours = Math.max(0, (now - s.created_at) / 3_600_000);
    const load = setLoad(s);
    const deposit = (id: MuscleId, w: number) => {
      if (id === 'cardio') return;
      const hl = MUSCLES[id].halfLifeHours;
      const remaining = load * w * Math.pow(0.5, hours / hl);
      fatigue.set(id, (fatigue.get(id) ?? 0) + remaining);
      if ((last.get(id) ?? 0) < s.created_at) last.set(id, s.created_at);
    };
    worked.primary.forEach((id) => deposit(id, 1));
    worked.secondary.forEach((id) => deposit(id, 0.5));
  }

  return MUSCLE_LIST.map((m) => {
    const f = fatigue.get(m.id) ?? 0;
    const status = f < FRESH_LINE ? 'fresh' : f < FATIGUED_LINE ? 'recovering' : 'fatigued';
    // Solve f * 0.5^(h/hl) = FRESH_LINE for h.
    const readyInHours = f <= FRESH_LINE ? 0 : Math.ceil((m.halfLifeHours * Math.log(f / FRESH_LINE)) / Math.log(2));
    return { id: m.id, name: m.name, fatigue: f, status, readyInHours, lastTrained: last.get(m.id) ?? null };
  });
}

/** Colour for the body map: green (fresh) through amber to red (fatigued). */
export function fatigueColor(f: number) {
  const t = Math.min(1, f / 2.4);
  // Fresh green, through orange, to red, in two segments. The same three tones as the state colours in the theme.
  const seg = (a: [number, number, number], b: [number, number, number], k: number) =>
    `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)}, ${Math.round(a[1] + (b[1] - a[1]) * k)}, ${Math.round(a[2] + (b[2] - a[2]) * k)})`;
  const green: [number, number, number] = [70, 201, 139];
  const amber: [number, number, number] = [242, 140, 40];
  const red: [number, number, number] = [240, 85, 78];
  return t < 0.5 ? seg(green, amber, t * 2) : seg(amber, red, (t - 0.5) * 2);
}

export function freshnessScore(states: MuscleState[], ids: MuscleId[]) {
  if (!ids.length) return 1;
  const vals = ids.filter((i) => i !== 'cardio').map((i) => states.find((s) => s.id === i)?.fatigue ?? 0);
  if (!vals.length) return 1;
  const worst = Math.max(...vals);
  return Math.max(0, 1 - worst / 2.4);
}
