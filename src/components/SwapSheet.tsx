import React, { useMemo } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { exerciseTitle } from '@/data/catalog';
import { alternativesFor, GEAR, GEAR_ORDER, groupById, wayOf, type Way } from '@/data/groups';
import { colors, space } from '@/theme';
import { H2, H3, LinkText, Row, Sheet, Small } from './ui';
import { WayRow } from './WayRow';

/** How many exercises to offer for each kind of equipment: the most standard ones. */
const PER_GEAR = 3;

/**
 * Replaces one exercise in a plan with the same movement done another way, grouped by the
 * equipment it needs. A movement nothing else can do falls back to the same main muscle.
 */
export function SwapSheet({ item, onClose, onPick }: { item: { machineId: string; variationId?: string | null } | null; onClose: () => void; onPick: (way: Way) => void }) {
  const { was, note, sections } = useMemo(() => {
    if (!item) return { was: '', note: '', sections: [] };
    const current = wayOf(item.machineId, item.variationId);
    const group = groupById(current?.groupId);
    let pool = group ? group.ways.filter((w) => w.key !== current?.key) : [];
    let same = true;
    if (!pool.length) {
      const alt = alternativesFor(item.machineId, item.variationId);
      pool = alt.ways;
      same = alt.sameMovement;
    }
    return {
      was: exerciseTitle(item.machineId, item.variationId).title,
      note: !pool.length ? '' : same && group ? `${group.name}, grouped by the equipment it needs.` : 'Nothing else does this exact movement. These work the same main muscle.',
      sections: GEAR_ORDER.map((gear) => ({ title: GEAR[gear].name, data: pool.filter((w) => w.gear === gear).slice(0, PER_GEAR) })).filter((s) => s.data.length),
    };
  }, [item]);

  return (
    <Sheet visible={!!item} onClose={onClose}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <H2 numberOfLines={2}>Swap {was}</H2>
            {note ? <Small>{note}</Small> : null}
          </View>
          <LinkText title="Close" onPress={onClose} />
        </Row>
        <SectionList
          sections={sections}
          keyExtractor={(way) => way.key}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderSectionHeader={({ section }) => <H3 style={styles.head}>{section.title}</H3>}
          ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
          ListEmptyComponent={<Small style={{ marginTop: space.lg }}>There is no other exercise in the library for this one. Remove it from the plan instead.</Small>}
          renderItem={({ item: way }) => <WayRow way={way} label={null} onPress={() => onPick(way)} />}
        />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { marginTop: space.lg, marginBottom: space.sm, paddingBottom: 6, borderBottomWidth: 1, borderColor: colors.border },
});
