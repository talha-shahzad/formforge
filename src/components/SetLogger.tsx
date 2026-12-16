import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { Machine } from '@/data/machines';
import { colors, radius, space, touch, type } from '@/theme';
import { Button, Label, Small } from './ui';

type Props = {
  machine: Machine;
  initialWeight?: number | null;
  initialReps?: number;
  onLog: (weight: number, reps: number, rpe: number | null) => Promise<void> | void;
  /** Simple mode: the effort score is left out. */
  simple?: boolean;
};

const RPE = [6, 7, 8, 9, 10];

/**
 * A ruled cell with the value in large ink numerals and a dark step button either side. Always
 * drawn on the platform. With `max` it stops there, or with `wrap` goes round to `min`, as a
 * clock does. `pad` writes one digit as two ("05").
 */
export function Stepper({
  label,
  unit,
  value,
  onChange,
  step,
  min = 0,
  max,
  wrap,
  pad,
  decimals = 0,
}: {
  label: string;
  /** Shown beside the label. Left out where the label already says it, as with reps. */
  unit?: string;
  value: number;
  onChange: (v: number) => void;
  step: number;
  min?: number;
  max?: number;
  wrap?: boolean;
  pad?: boolean;
  decimals?: number;
}) {
  const show = (v: number) => {
    const t = decimals ? String(+v.toFixed(decimals)) : String(Math.round(v));
    return pad ? t.padStart(2, '0') : t;
  };
  const [text, setText] = useState(show(value));
  useEffect(() => setText(show(value)), [value, decimals, pad]);
  // Keeps a value in range: stopping at the ends, or going round when it wraps.
  const fit = (v: number) => {
    if (max == null) return Math.max(min, v);
    if (!wrap) return Math.min(max, Math.max(min, v));
    const span = max - min + step;
    return min + ((((v - min) % span) + span) % span);
  };
  const commit = (t: string) => {
    const n = parseFloat(t.replace(',', '.'));
    if (!isNaN(n)) onChange(fit(n));
    else setText(show(value));
  };
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Label>{unit ? `${label} · ${unit}` : label}</Label>
      <View style={styles.cell}>
        <Pressable
          style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.7 }]}
          onPress={() => onChange(fit(+(value - step).toFixed(2)))}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label.toLowerCase()}`}>
          <Ionicons name="remove" size={24} color={colors.platform} />
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          onBlur={() => commit(text)}
          onSubmitEditing={() => commit(text)}
          keyboardType="decimal-pad"
          selectTextOnFocus
          selectionColor={colors.onPlatformMuted}
          cursorColor={colors.onPlatform}
          accessibilityLabel={unit ? `${label}, ${unit}` : label}
          style={styles.input}
        />
        <Pressable
          style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.7 }]}
          onPress={() => onChange(fit(+(value + step).toFixed(2)))}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label.toLowerCase()}`}>
          <Ionicons name="add" size={24} color={colors.platform} />
        </Pressable>
      </View>
    </View>
  );
}

/** The set logger. It lives on the platform, so its colours are ink on birch. */
export function SetLogger({ machine, initialWeight, initialReps, onLog, simple }: Props) {
  const cardio = machine.load === 'cardio';
  const [weight, setWeight] = useState<number>(initialWeight ?? (cardio || machine.load === 'body' ? 0 : 20));
  const [reps, setReps] = useState<number>(initialReps ?? (cardio ? 20 : machine.repRange[1]));
  const [rpe, setRpe] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialWeight != null) setWeight(initialWeight);
  }, [initialWeight]);
  useEffect(() => {
    if (initialReps != null && initialReps > 0) setReps(initialReps);
  }, [initialReps]);

  const submit = async () => {
    setBusy(true);
    try {
      await onLog(weight, reps, rpe);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {!cardio && (
          <Stepper
            label={machine.load === 'assisted' ? 'Assistance' : machine.load === 'body' ? 'Added' : 'Weight'}
            unit="kg"
            value={weight}
            onChange={setWeight}
            step={machine.weightStep || 2.5}
            decimals={1}
          />
        )}
        <Stepper label={cardio ? 'Time' : 'Reps'} unit={cardio ? 'min' : undefined} value={reps} onChange={(v) => setReps(Math.round(v))} step={1} min={1} />
      </View>
      {!cardio && !simple && (
        <View style={{ gap: 6 }}>
          <Label>Effort · RPE, optional</Label>
          <View style={styles.rpeRow}>
            {RPE.map((r, i) => (
              <Pressable
                key={r}
                onPress={() => setRpe(rpe === r ? null : r)}
                accessibilityRole="button"
                accessibilityState={{ selected: rpe === r }}
                accessibilityLabel={`Effort ${r} out of 10`}
                style={[styles.rpe, i > 0 && styles.rpeRule, rpe === r && styles.rpeOn]}>
                <Text style={[styles.rpeText, rpe === r && { color: colors.accent }]}>{r}</Text>
              </Pressable>
            ))}
          </View>
          <Small>10 means nothing left. 8 means two reps in reserve.</Small>
        </View>
      )}
      <Button title={cardio ? 'Log session' : 'Log set'} onPress={submit} loading={busy} />
    </View>
  );
}

const RULE = 2;

const styles = StyleSheet.create({
  cell: { flexDirection: 'row', height: 56, borderWidth: RULE, borderColor: colors.onPlatform, borderRadius: radius.md, overflow: 'hidden' },
  stepBtn: { width: touch, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.onPlatform },
  input: { ...type.numLarge, flex: 1, fontSize: 30, lineHeight: 34, textAlign: 'center', color: colors.onPlatform, padding: 0 },
  rpeRow: { flexDirection: 'row', height: 48, borderWidth: RULE, borderColor: colors.onPlatform, borderRadius: radius.md, overflow: 'hidden' },
  rpe: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rpeRule: { borderLeftWidth: RULE, borderColor: colors.onPlatform },
  rpeOn: { backgroundColor: colors.onPlatform },
  rpeText: { ...type.num, fontSize: 22, lineHeight: 24, color: colors.onPlatform },
});
