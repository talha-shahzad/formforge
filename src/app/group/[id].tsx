import React, { useMemo, useState } from 'react';
import { ScrollView, SectionList, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ExerciseTile, inPairs, TileRow } from '@/components/ExerciseTile';
import { Body, Chip, H1, H2, H3, Label, Row, Screen, SearchField, Small } from '@/components/ui';
import { sourceFor } from '@/data/catalog';
import { isGentle } from '@/data/gentle';
import { GEAR, GEAR_ORDER, groupById, type GearId } from '@/data/groups';
import { MACHINE_BY_ID } from '@/data/machines';
import { MUSCLES } from '@/data/muscles';
import { colors, space } from '@/theme';

/** A search box only earns its place once the list is too long to scan. */
const SEARCH_FROM = 13;

const isGear = (g: string | undefined): g is GearId => !!g && g in GEAR;

/**
 * One movement, every way to do it: the exercises grouped by the equipment they need. Opened from
 * the Library's exercise list and from "Other ways to do it" on an exercise page.
 */
export default function GroupScreen() {
  // `gear` opens on one kind of equipment; `q` carries a search over from the Library.
  // `gentle` carries the Library's Gentle filter over.
  const { id, gear: gearParam, q: qParam, gentle: gentleParam } = useLocalSearchParams<{ id: string; gear?: string; q?: string; gentle?: string }>();
  const [gentle, setGentle] = useState(gentleParam === '1');
  const group = groupById(id);
  const [gear, setGear] = useState<GearId | 'all'>(isGear(gearParam) ? gearParam : 'all');
  const [q, setQ] = useState(qParam ?? '');

  const sections = useMemo(() => {
    if (!group) return [];
    const s = q.trim().toLowerCase();
    return GEAR_ORDER.filter((g) => gear === 'all' || g === gear)
      .map((g) => {
        const ways = group.ways.filter((w) => w.gear === g && (!s || w.search.includes(s)) && (!gentle || isGentle(w, sourceFor(w.variation)?.level)));
        return { title: GEAR[g].name, count: ways.length, data: inPairs(ways) };
      })
      .filter((sec) => sec.count > 0);
  }, [group, gear, q, gentle]);

  if (!group) {
    return (
      <Screen style={{ padding: space.lg }}>
        <H2>Exercise not found</H2>
      </Screen>
    );
  }

  const muscles = group.muscles.map((m) => MUSCLES[m].name.toLowerCase()).join(' and ');
  const count = (g: GearId) => group.ways.filter((w) => w.gear === g).length;

  return (
    <Screen>
      <SectionList
        sections={sections}
        keyExtractor={(row) => row[0].key}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={5}
        contentContainerStyle={styles.page}
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            <View style={{ gap: space.xs }}>
              <H1>{group.name}</H1>
              <Body>
                {muscles ? `Works the ${muscles}. ` : ''}
                {group.ways.length} exercises across {group.gears.length} kind{group.gears.length === 1 ? '' : 's'} of equipment. Pick what you have.
              </Body>
            </View>
            {group.gears.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ marginHorizontal: -space.lg }}>
                <Chip label={`All (${group.ways.length})`} active={gear === 'all'} onPress={() => setGear('all')} />
                {group.gears.map((g) => (
                  <Chip key={g} label={`${GEAR[g].name} (${count(g)})`} active={gear === g} onPress={() => setGear(g)} />
                ))}
              </ScrollView>
            ) : null}
            <Row style={{ justifyContent: 'space-between' }}>
              <Small style={{ flex: 1 }}>{gentle ? 'Showing gentle exercises only: beginner level, on a machine, a cable or a band, or on the floor.' : 'Gentle shows only beginner exercises on a machine, a cable or a band, or on the floor.'}</Small>
              <Chip label="Gentle" active={gentle} onPress={() => setGentle((g) => !g)} />
            </Row>
            {group.ways.length >= SEARCH_FROM ? <SearchField placeholder={`Search ${group.ways.length} exercises`} value={q} onChangeText={setQ} /> : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Row style={styles.sectionHead}>
            <H3>{section.title}</H3>
            <Label>{section.count}</Label>
          </Row>
        )}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        ListEmptyComponent={<Small style={{ marginTop: space.xl, textAlign: 'center' }}>{gentle ? 'No gentle exercise here matches. Turn Gentle off to see the rest.' : 'No exercise matches that search.'}</Small>}
        renderItem={({ item: row }) => (
          <TileRow>
            {row.map((w) => (
              <ExerciseTile
                key={w.key}
                variation={w.variation}
                // Where it is done (the rack, the leg press), unless the heading above already says so.
                sub={MACHINE_BY_ID[w.machineId]?.multi ? undefined : MACHINE_BY_ID[w.machineId]?.name}
                onPress={() => router.push({ pathname: '/machine/[id]', params: { id: w.machineId, v: w.variation.id } })}
              />
            ))}
          </TileRow>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, paddingBottom: 48 },
  chips: { gap: space.sm, paddingHorizontal: space.lg },
  sectionHead: { justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.xl, marginBottom: space.sm, paddingBottom: 6, borderBottomWidth: 1, borderColor: colors.border },
});
