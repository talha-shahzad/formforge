import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { exerciseOf, exerciseTitle } from '@/data/catalog';
import { MACHINE_BY_ID } from '@/data/machines';
import { getOpenSession, getSetsForSession, type SetRow } from './db';
import { setsDone, type WorkoutPlan } from './workout-builder';

export type ActiveWorkout = {
  title: string;
  startedAt: number;
  /** When these figures were read. Elapsed time is measured to here, so it moves when this does. */
  now: number;
  setCount: number;
  /** Total kg lifted so far (weight x reps). */
  volume: number;
  /** Where the next set goes: the plan's next unfinished exercise, else the one logged last. */
  next: {
    machineId: string;
    variationId: string | null;
    name: string;
    /** Weight and reps to show beside it, when there is a target or a previous set. Null for cardio and for a plan item with no target yet. */
    weight: number | null;
    reps: number | null;
    /** True when the numbers are what was just lifted, false when they are the plan's target. */
    fromLastSet: boolean;
  } | null;
};

function nextFromPlan(plan: WorkoutPlan, sets: SetRow[]): ActiveWorkout['next'] {
  for (const item of plan.items) {
    const machine = MACHINE_BY_ID[item.machineId];
    if (!machine) continue;
    if (setsDone(item, sets) >= item.sets) continue;
    return {
      machineId: item.machineId,
      variationId: item.variationId ?? null,
      name: exerciseTitle(item.machineId, item.variationId).title,
      weight: machine.load === 'cardio' ? null : item.weight,
      reps: machine.load === 'cardio' ? null : item.reps,
      fromLastSet: false,
    };
  }
  return null;
}

function nextFromLastSet(sets: SetRow[]): ActiveWorkout['next'] {
  const last = sets[sets.length - 1];
  const machine = last && MACHINE_BY_ID[last.machine_id];
  if (!last || !machine) return null;
  const cardio = machine.load === 'cardio';
  return {
    machineId: last.machine_id,
    variationId: last.variation_id && exerciseOf(last.machine_id, last.variation_id)?.id === last.variation_id ? last.variation_id : null,
    name: exerciseTitle(last.machine_id, last.variation_id).title,
    weight: cardio ? null : last.weight,
    reps: cardio ? null : last.reps,
    fromLastSet: true,
  };
}

/** Where the next set goes: the plan's next unfinished exercise, else the exercise logged last. Null before anything is logged on an unplanned workout. */
export function nextSet(plan: WorkoutPlan | null, sets: SetRow[]): ActiveWorkout['next'] {
  return (plan && nextFromPlan(plan, sets)) ?? nextFromLastSet(sets);
}

/** The workout in progress, refreshed whenever the screen using it comes into focus. Null when none is running; undefined until the first read comes back. */
export function useActiveWorkout(): ActiveWorkout | null | undefined {
  const db = useSQLiteContext();
  const [active, setActive] = useState<ActiveWorkout | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const session = await getOpenSession(db);
        if (!session) {
          if (alive) setActive(null);
          return;
        }
        const sets = await getSetsForSession(db, session.id);
        let plan: WorkoutPlan | null = null;
        try {
          plan = session.plan ? (JSON.parse(session.plan) as WorkoutPlan) : null;
        } catch {
          plan = null; // a plan saved by an older version: fall back to the last set
        }
        if (!alive) return;
        setActive({
          title: session.title ?? 'Workout',
          startedAt: session.started_at,
          now: Date.now(),
          setCount: sets.length,
          volume: sets.reduce((a, s) => a + s.weight * s.reps, 0),
          next: nextSet(plan, sets),
        });
      })();
      // Keep the elapsed time moving while the screen stays open.
      const t = setInterval(() => setActive((a) => (a ? { ...a, now: Date.now() } : a)), 30_000);
      return () => {
        alive = false;
        clearInterval(t);
      };
    }, [db])
  );

  return active;
}
