import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Cells, Empty, H3, Label, Row, Screen, ScreenTitle, Small } from '@/components/ui';
import { getRecentSets, getSessions, type SessionRow, type SetRow } from '@/lib/db';
import { formatDate, formatTime, relativeDays, thousands } from '@/lib/format';
import { colors, radius, space } from '@/theme';

type Session = SessionRow & { set_count: number; volume: number };

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [weekSets, setWeekSets] = useState<SetRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [s, w] = await Promise.all([getSessions(db), getRecentSets(db, Date.now() - 7 * 86_400_000)]);
        setSessions(s);
        setWeekSets(w);
      })();
    }, [db])
  );

  const week = useMemo(() => {
    const volume = weekSets.reduce((a, s) => a + s.weight * s.reps, 0);
    const sessionsThisWeek = new Set(weekSets.map((s) => s.session_id)).size;
    const exercises = new Set(weekSets.map((s) => `${s.machine_id}|${s.variation_id ?? ''}`)).size;
    return { volume, sessionsThisWeek, sets: weekSets.length, exercises };
  }, [weekSets]);

  return (
    <Screen shield>
      <FlatList
        data={sessions}
        keyExtractor={(s) => String(s.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: space.sm, marginBottom: space.md }}>
            <ScreenTitle title="History" style={{ paddingHorizontal: 0 }} />
            <H3>Last 7 days</H3>
            <Cells
              flex={[1, 0.8, 1.3, 1]}
              items={[
                { label: 'Workouts', value: String(week.sessionsThisWeek) },
                { label: 'Sets', value: String(week.sets) },
                { label: 'Volume', value: `${thousands(week.volume)} kg` },
                { label: 'Exercises', value: String(week.exercises) },
              ]}
            />
            {sessions.length > 0 ? <H3 style={{ marginTop: space.lg }}>Finished workouts</H3> : null}
          </View>
        }
        ListEmptyComponent={<Empty title="No finished workouts yet" hint="Finish a workout from the Workout tab and it appears here with every set, weight and time." />}
        renderItem={({ item }) => <SessionCard s={item} />}
      />
    </Screen>
  );
}

function SessionCard({ s }: { s: Session }) {
  const duration = s.ended_at ? Math.round((s.ended_at - s.started_at) / 60000) : 0;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/history/[id]', params: { id: String(s.id) } })}
      accessibilityRole="button"
      android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.82 }]}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <H3 style={{ flex: 1 }} numberOfLines={1}>
          {s.title ?? 'Workout'}
        </H3>
        <Label style={{ color: colors.text }}>{relativeDays(s.started_at)}</Label>
      </Row>
      <Small>
        {formatDate(s.started_at)} at {formatTime(s.started_at)}
      </Small>
      <Cells
        style={{ marginTop: space.sm }}
        flex={[0.8, 1.4, 1]}
        items={[
          { label: 'Sets', value: String(s.set_count) },
          { label: 'Volume', value: `${thousands(s.volume)} kg` },
          { label: 'Time', value: `${duration} min` },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.lg, gap: 10, paddingBottom: 40 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.lg, gap: 2, overflow: 'hidden' },
});
