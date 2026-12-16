import React from 'react';
import { router } from 'expo-router';
import type { ActiveWorkout } from '@/lib/active-workout';
import { kg, minutesSince, thousands } from '@/lib/format';
import { RestTimer } from './RestTimer';
import { View } from 'react-native';
import { Button, Cells, H2, Label, Platform } from './ui';

/** No workout running: the platform offers the two ways to start one. */
export function StartWorkoutPanel({ onStartEmpty }: { onStartEmpty: () => void }) {
  return (
    <Platform>
      <H2>No workout running</H2>
      <Button title="Build a workout" arrow onPress={() => router.push('/workout/plan')} />
      <Button title="Start empty workout" variant="secondary" onPress={onStartEmpty} />
    </Platform>
  );
}

/**
 * The workout in progress, on the platform: how far along it is and one button that opens the
 * exercise the next set belongs to.
 */
export function ActiveWorkoutPanel({ workout }: { workout: ActiveWorkout }) {
  const { next } = workout;
  // A target with no weight yet (a first visit, or a body-weight exercise) still has its reps.
  // Cardio is logged by time, so it has neither.
  const figures = !next ? 'Not set' : next.reps == null ? 'By time' : next.weight ? `${kg(next.weight)} × ${next.reps}` : `${next.reps} reps`;
  return (
    <Platform>
      <View style={{ gap: 2 }}>
        <H2 numberOfLines={2}>{workout.title}</H2>
        <Label>In progress · {minutesSince(workout.startedAt, workout.now)} min</Label>
      </View>
      <Cells
        flex={[0.7, 1.3, 1.5]}
        items={[
          { label: 'Sets', value: String(workout.setCount) },
          { label: 'Volume', value: `${thousands(workout.volume)} kg` },
          { label: next?.fromLastSet ? 'Last set' : 'Next set', value: figures },
        ]}
      />
      {next ? (
        <Button
          title="Log next set"
          detail={next.name}
          arrow
          onPress={() => router.push({ pathname: '/machine/[id]', params: next.variationId ? { id: next.machineId, v: next.variationId } : { id: next.machineId } })}
        />
      ) : (
        <Button title="Open workout" arrow onPress={() => router.navigate('/(tabs)/workout')} />
      )}
      <RestTimer />
    </Platform>
  );
}
