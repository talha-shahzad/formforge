import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { sourceFor } from '@/data/catalog';
import { GEAR, type Way } from '@/data/groups';
import { MACHINE_BY_ID } from '@/data/machines';
import { colors, radius, space } from '@/theme';
import { MachineThumb } from './MachineThumb';
import { H3, Small } from './ui';

/** The start-position photo of an exercise, or its station's picture when the exercise has none. */
export function WayThumb({ way, width, height }: { way: Way; width: number; height: number }) {
  const photo = sourceFor(way.variation)?.photos[0];
  if (photo == null) return <MachineThumb machine={MACHINE_BY_ID[way.machineId]} width={width} height={height} />;
  return <Image source={photo} style={{ width, height, borderRadius: radius.md, backgroundColor: colors.well }} contentFit="cover" />;
}

/**
 * One way to do a movement: its photo, the equipment it needs, and its name. `label` replaces the
 * equipment line; pass null to leave it out where a heading above already says it.
 */
export function WayRow({ way, onPress, label }: { way: Way; onPress: () => void; label?: string | null }) {
  // "Machines" says too little when the question is which one, so a machine is named.
  const line = label === undefined ? (way.gear === 'machine' ? MACHINE_BY_ID[way.machineId]?.name : GEAR[way.gear].name) : label;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${way.name}, ${GEAR[way.gear].name}`}
      android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.82 }]}>
      <WayThumb way={way} width={84} height={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <H3 numberOfLines={2}>{way.name}</H3>
        {line ? <Small numberOfLines={1}>{line}</Small> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.sm, overflow: 'hidden' },
});
