import React, { useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { exerciseName } from '@/data/catalog';
import { MUSCLES } from '@/data/muscles';
import type { Variation } from '@/data/variation-types';
import { colors, space } from '@/theme';
import { ExerciseTile, inPairs, TileRow } from './ExerciseTile';
import { H2, H3, Label, LinkText, Row, SearchField, Sheet, Small } from './ui';

/**
 * Every exercise on a machine as a packed grid of photos in equal cells, grouped by the main
 * muscle worked, with search. You find the exercise by sight first, by name second.
 */
export function ExercisePicker({
  visible,
  title,
  variations,
  selectedId,
  onClose,
  onPick,
}: {
  visible: boolean;
  title: string;
  variations: Variation[];
  selectedId?: string;
  onClose: () => void;
  onPick: (id: string) => void;
}) {
  const [q, setQ] = useState('');

  // One section per muscle, each cut into rows of two cells.
  const sections = useMemo(() => {
    const s = q.trim().toLowerCase();
    const groups = new Map<string, Variation[]>();
    for (const v of variations) {
      const name = exerciseName(v);
      const muscle = MUSCLES[v.primary[0]]?.name ?? 'Other';
      if (s && !name.toLowerCase().includes(s) && !v.name.toLowerCase().includes(s) && !muscle.toLowerCase().includes(s)) continue;
      groups.set(muscle, [...(groups.get(muscle) ?? []), v]);
    }
    return [...groups.entries()].map(([muscle, list]) => ({ title: muscle, count: list.length, data: inPairs(list) }));
  }, [variations, q]);

  return (
    <Sheet visible={visible} onClose={onClose}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <H2 numberOfLines={1}>{title}</H2>
            <Small>{variations.length} exercises</Small>
          </View>
          <LinkText title="Close" onPress={onClose} />
        </Row>
        <SearchField placeholder="Search exercises or muscles" value={q} onChangeText={setQ} />
        <SectionList
          sections={sections}
          keyExtractor={(row) => row[0].id}
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={6}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderSectionHeader={({ section }) => (
            <Row style={styles.sectionHead}>
              <H3>{section.title}</H3>
              <Label>{section.count}</Label>
            </Row>
          )}
          ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
          ListEmptyComponent={<Small style={{ marginTop: space.lg, textAlign: 'center' }}>No exercise matches that search.</Small>}
          renderItem={({ item: row }) => (
            <TileRow>
              {row.map((v) => (
                <ExerciseTile key={v.id} variation={v} active={v.id === selectedId} onPress={() => onPick(v.id)} />
              ))}
            </TileRow>
          )}
        />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sectionHead: { justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.lg, marginBottom: space.sm, paddingBottom: 6, borderBottomWidth: 1, borderColor: colors.border },
});
