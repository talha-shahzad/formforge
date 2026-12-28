import React from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ExerciseTile, inPairs, TileRow } from '@/components/ExerciseTile';
import { Body, H1, H2, H3, Label, Row, Screen, Small } from '@/components/ui';
import { CARE_AREAS, caresFor, GENTLE_KINDS, gentleWays, leftOut, type GentleKind } from '@/data/gentle';
import { AREAS, groupById, type AreaId } from '@/data/groups';
import { listOf } from '@/lib/format';
import { useProfile } from '@/lib/profile';
import { colors, space } from '@/theme';

/** Legs first: they are where most beginners start, and where the most gentle exercises are. */
const ORDER: AreaId[] = ['legs', 'back', 'chest', 'shoulders', 'arms', 'core'];

/**
 * Gentle exercises, step two: every one you can do with the kind of equipment chosen, by the part
 * of the body it works. Exercises that load an area you said needs care are left out or marked.
 */
export default function GentleKindScreen() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const info = GENTLE_KINDS.find((k) => k.id === kind);
  const profile = useProfile();
  const care = profile?.care ?? [];

  if (!info) {
    return (
      <Screen style={{ padding: space.lg }}>
        <H2>Nothing here</H2>
      </Screen>
    );
  }

  const all = gentleWays(info.id as GentleKind);
  const kept = all.filter((w) => !leftOut(w.machineId, w.variation.id, care));
  const dropped = all.length - kept.length;
  const sections = ORDER.map((area) => {
    const ways = kept.filter((w) => groupById(w.groupId)?.area === area);
    return { title: AREAS.find((a) => a.id === area)!.name, count: ways.length, data: inPairs(ways) };
  }).filter((s) => s.count > 0);
  const careNames = care.map((c) => CARE_AREAS.find((a) => a.id === c)!.label.toLowerCase());

  return (
    <Screen>
      <Stack.Screen options={{ title: info.name.toUpperCase() }} />
      <SectionList
        sections={sections}
        keyExtractor={(row) => row[0].key}
        stickySectionHeadersEnabled={false}
        initialNumToRender={5}
        contentContainerStyle={styles.page}
        ListHeaderComponent={
          <View style={{ gap: space.sm }}>
            <H1>Gentle · {info.name}</H1>
            <Body>{info.about}</Body>
            <Small>
              {kept.length} exercises, by the part of the body they work. Press one for its photos, steps and a figure doing it.
              {dropped ? ` ${dropped} that load your ${listOf(careNames)} most ${dropped === 1 ? 'is' : 'are'} left out.` : ''}
            </Small>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Row style={styles.sectionHead}>
            <H3>{section.title}</H3>
            <Label>{section.count}</Label>
          </Row>
        )}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        renderItem={({ item: row }) => (
          <TileRow>
            {row.map((w) => {
              const marks = caresFor(w, care);
              return (
                <ExerciseTile
                  key={w.key}
                  variation={w.variation}
                  // A mark beats the movement's name: it is the one thing to know before starting.
                  sub={marks.length ? `Go light: ${listOf(marks.map((m) => CARE_AREAS.find((a) => a.id === m.area)!.label.toLowerCase()))}` : (groupById(w.groupId)?.name ?? null)}
                  onPress={() => router.push({ pathname: '/machine/[id]', params: { id: w.machineId, v: w.variation.id } })}
                />
              );
            })}
          </TileRow>
        )}
        ListFooterComponent={
          <Small style={{ marginTop: space.xl }}>
            {info.id === 'bodyweight' ? 'Move slowly, and end each set while you could still do a few more.' : 'Start light: a weight you could lift a few more times than the reps asked for.'} Stop any exercise that hurts. Rules of thumb, not medical advice.
          </Small>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, paddingBottom: 48 },
  sectionHead: { justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.xl, marginBottom: space.sm, paddingBottom: 6, borderBottomWidth: 1, borderColor: colors.border },
});
