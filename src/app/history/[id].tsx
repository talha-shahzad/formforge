import React, { useCallback, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, Card, Cells, H2, H3, Label, LinkText, Num, Row, Screen, Small } from '@/components/ui';
import { exerciseTitle } from '@/data/catalog';
import { MACHINE_BY_ID } from '@/data/machines';
import { deleteSession, getSession, getSetsForSession, type SessionRow, type SetRow } from '@/lib/db';
import { formatDate, formatTime, kg, setText, thousands } from '@/lib/format';
import { bestE1rm } from '@/lib/overload';
import { colors, space } from '@/theme';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [sets, setSets] = useState<SetRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      const sid = Number(id);
      if (!sid) return;
      (async () => {
        const [s, list] = await Promise.all([getSession(db, sid), getSetsForSession(db, sid)]);
        setSession(s);
        setSets(list);
      })();
    }, [db, id])
  );

  const grouped = useMemo(() => {
    // One group per exercise: the same machine can appear twice if two exercises were done on it.
    const map = new Map<string, SetRow[]>();
    for (const s of sets) {
      const key = `${s.machine_id}|${s.variation_id ?? ''}`;
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return [...map.values()];
  }, [sets]);

  if (!session) {
    return (
      <Screen style={{ padding: space.lg }}>
        <H2>Session not found</H2>
      </Screen>
    );
  }

  const volume = sets.reduce((a, s) => a + s.weight * s.reps, 0);
  const duration = session.ended_at ? Math.round((session.ended_at - session.started_at) / 60000) : 0;

  const remove = () =>
    Alert.alert('Delete this workout?', `${sets.length === 1 ? "Its 1 set is" : `All ${sets.length} sets in it are`} removed from your history. This cannot be undone.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete workout',
        style: 'destructive',
        onPress: async () => {
          await deleteSession(db, session.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: (session.title ?? 'Workout').toUpperCase() }} />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={{ gap: space.sm }}>
          <H3>{formatDate(session.started_at)}</H3>
          <Cells
            flex={[1.2, 1.1, 0.7, 1.4]}
            items={[
              { label: 'Start', value: formatTime(session.started_at) },
              { label: 'Time', value: `${duration} min` },
              { label: 'Sets', value: String(sets.length) },
              { label: 'Volume', value: `${thousands(volume)} kg` },
            ]}
          />
        </View>

        {grouped.map((list) => {
          const { machine_id: machineId, variation_id: variationId } = list[0];
          const cardio = MACHINE_BY_ID[machineId]?.load === 'cardio';
          const label = exerciseTitle(machineId, variationId);
          return (
            <Card key={`${machineId}|${variationId ?? ''}`} style={{ paddingBottom: space.xs }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: space.sm }}>
                <View style={{ flex: 1 }}>
                  <H3>{label.title}</H3>
                  <Small>
                    {label.on ? `${label.on} · ` : ''}
                    {cardio ? `${list.length} session${list.length === 1 ? '' : 's'}` : bestE1rm(list) > 0 ? `Estimated one-rep max ${Math.round(bestE1rm(list))} kg` : `${list.length} set${list.length === 1 ? '' : 's'}, no weight added`}
                  </Small>
                </View>
                <LinkText title="Open" onPress={() => router.push({ pathname: '/machine/[id]', params: variationId ? { id: machineId, v: variationId } : { id: machineId } })} />
              </Row>
              {list.map((s, i) => (
                <View key={s.id} style={styles.setRow}>
                  <Label style={{ width: 22 }}>{i + 1}</Label>
                  <Num style={{ flex: 1, fontSize: 22, lineHeight: 26 }} numberOfLines={1}>
                    {setText(s, cardio)}
                  </Num>
                  {s.rpe ? <Label>RPE {s.rpe}</Label> : null}
                  <Label style={{ width: 78, textAlign: 'right' }}>{formatTime(s.created_at)}</Label>
                </View>
              ))}
            </Card>
          );
        })}

        <Button title="Delete this workout" variant="danger" onPress={remove} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.lg, paddingBottom: 48 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44, borderTopWidth: 1, borderColor: colors.border },
});
