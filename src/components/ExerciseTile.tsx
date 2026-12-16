import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { exerciseName, sourceFor } from '@/data/catalog';
import type { Variation } from '@/data/variation-types';
import { colors, radius, space } from '@/theme';
import { Label, Small } from './ui';

/**
 * One exercise as a photo in a fixed 3:2 cell with its name beneath. Cells sit two to a row, so an
 * exercise is found by sight first and by name second. `sub` is the line under the name; it
 * defaults to the exercise's level.
 */
export function ExerciseTile({ variation, sub, active, onPress }: { variation: Variation; sub?: string | null; active?: boolean; onPress: () => void }) {
  const source = sourceFor(variation);
  const note = sub === undefined ? source?.level : sub;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
      style={({ pressed }) => [styles.cell, active && { borderColor: colors.accent }, pressed && { opacity: 0.8 }]}>
      {source?.photos[0] != null ? <Image source={source.photos[0]} style={styles.photo} contentFit="cover" /> : <View style={styles.photo} />}
      <View style={styles.caption}>
        <Label style={{ color: colors.text }} numberOfLines={2}>
          {exerciseName(variation)}
        </Label>
        {note ? <Small numberOfLines={1}>{note}</Small> : null}
      </View>
    </Pressable>
  );
}

/** Lays tiles out two to a row; a lone last tile keeps its half width. */
export function TileRow({ children }: { children: React.ReactNode[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {children}
      {children.length < 2 ? <View style={{ flex: 1 }} /> : null}
    </View>
  );
}

/** Cuts a list into rows of two. */
export function inPairs<T>(list: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2));
  return rows;
}

const styles = StyleSheet.create({
  cell: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, overflow: 'hidden' },
  // The source photos are 850 x 567, so the cell keeps their 3:2 shape and nothing is cropped away.
  photo: { width: '100%', aspectRatio: 1.5, backgroundColor: colors.well },
  caption: { padding: space.sm, gap: 2, minHeight: 62 },
});
