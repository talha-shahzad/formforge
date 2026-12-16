import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { MACHINES } from '@/data/machines';
import { colors, radius, space } from '@/theme';
import { MachineThumb } from './MachineThumb';
import { H2, H3, LinkText, Row, SearchField, Sheet, Small } from './ui';

export function MachinePicker({ visible, onClose, onPick, exclude = [] }: { visible: boolean; onClose: () => void; onPick: (id: string) => void; exclude?: string[] }) {
  const [q, setQ] = useState('');
  const data = MACHINES.filter((m) => !exclude.includes(m.id)).filter((m) => {
    const s = q.trim().toLowerCase();
    return !s || m.name.toLowerCase().includes(s) || m.aliases.some((a) => a.includes(s));
  });
  return (
    <Sheet visible={visible} onClose={onClose}>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>Machines and equipment</H2>
          <LinkText title="Close" onPress={onClose} />
        </Row>
        <SearchField placeholder="Search machines and equipment" value={q} onChangeText={setQ} autoFocus />
        <FlatList
          data={data}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: space.sm, paddingBottom: 40 }}
          ListEmptyComponent={<Small style={{ marginTop: space.lg, textAlign: 'center' }}>Nothing matches that search.</Small>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onPick(item.id)}
              accessibilityRole="button"
              android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
              <MachineThumb machine={item} width={78} height={54} />
              <View style={{ flex: 1, gap: 2 }}>
                <H3 numberOfLines={1}>{item.name}</H3>
                <Small numberOfLines={1}>{item.aliases.join(', ')}</Small>
              </View>
            </Pressable>
          )}
        />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.sm, overflow: 'hidden' },
});
