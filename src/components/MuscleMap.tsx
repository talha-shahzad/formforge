import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MUSCLES, type MuscleId } from '@/data/muscles';
import { colors } from '@/theme';
import { BodyMap } from './BodyMap';
import { Body, Small } from './ui';

const IDLE = colors.figure;

/** Front and back body map with the muscles an exercise works picked out. */
export function MuscleMap({ primary, secondary }: { primary: MuscleId[]; secondary: MuscleId[] }) {
  const fill = (id: MuscleId) => (primary.includes(id) ? colors.muscleMain : secondary.includes(id) ? colors.muscleAssist : IDLE);
  const row = (label: string, color: string, ids: MuscleId[]) =>
    ids.length ? (
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Body style={{ flex: 1 }}>
          <Body style={{ color: colors.muted }}>{label} </Body>
          {ids.map((id) => MUSCLES[id].name).join(', ')}
        </Body>
      </View>
    ) : null;

  return (
    <View style={{ gap: 8 }}>
      <View style={{ alignItems: 'center' }}>
        <BodyMap fill={fill} width={270} />
      </View>
      {row('Main:', colors.muscleMain, primary)}
      {row('Assisting:', colors.muscleAssist, secondary)}
      {!primary.length && !secondary.length ? <Small>No muscle data for this exercise.</Small> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  dot: { width: 10, height: 10, marginTop: 6 },
});
