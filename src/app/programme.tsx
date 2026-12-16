import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Body, Button, Card, Chip, ChipRow, H2, H3, Label, Platform, Row, Screen, Small } from '@/components/ui';
import { MACHINE_BY_ID } from '@/data/machines';
import type { CareArea } from '@/data/gentle';
import { getActiveGym } from '@/lib/db';
import { loadProfile } from '@/lib/profile';
import { programmeAhead, removeProgramme, sessionFor, startProgramme, WEEKS, type Session } from '@/lib/programme';
import { DAY_SHORT } from '@/lib/week';
import { space } from '@/theme';

/** Monday, Wednesday, Friday: a day of rest after each session. */
const DEFAULT_DAYS = [1, 3, 5];

/**
 * The beginner programme: pick two or three training days and the app fills eight weeks of the
 * calendar with two machine sessions that take turns. Each day it writes can then be changed like
 * any other.
 */
export default function ProgrammeScreen() {
  const db = useSQLiteContext();
  const [days, setDays] = useState<number[]>(DEFAULT_DAYS);
  const [gym, setGym] = useState<string[] | null>(null);
  const [ahead, setAhead] = useState(0);
  const [care, setCare] = useState<CareArea[]>([]);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const [g, left, profile] = await Promise.all([getActiveGym(db), programmeAhead(db), loadProfile(db)]);
        if (!alive) return;
        setCare(profile?.care ?? []);
        setGym(g ? (JSON.parse(g.machine_ids) as string[]) : null);
        setAhead(left.length);
      })();
      return () => {
        alive = false;
      };
    }, [db])
  );

  const toggle = (day: number) => setDays((d) => (d.includes(day) ? d.filter((x) => x !== day) : [...d, day]));
  const fits = days.length === 2 || days.length === 3;
  // The fullest version of each session, so the page shows every machine the programme will ask for.
  const a = sessionFor('A', WEEKS, gym, care);
  const b = sessionFor('B', WEEKS, gym, care);
  const enough = a.slots.length >= 3 && b.slots.length >= 3;

  const place = async () => {
    setBusy(true);
    const { placed, kept } = await startProgramme(db, days, gym, care);
    setBusy(false);
    Alert.alert(
      'Programme added',
      `${placed} session${placed === 1 ? '' : 's'} over ${WEEKS} weeks are now in your weeks.${kept ? ` ${kept} day${kept === 1 ? ' was' : 's were'} left alone because you had already planned ${kept === 1 ? 'it' : 'them'}.` : ''}`,
      [{ text: 'See my week', onPress: () => router.navigate('/(tabs)/workout') }]
    );
  };

  const remove = () =>
    Alert.alert('Remove the programme?', `Its ${ahead} remaining session${ahead === 1 ? '' : 's'} are taken out of your weeks. Days you planned yourself and workouts already done stay.`, [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await removeProgramme(db); setAhead(0); } },
    ]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        <Body>
          Eight weeks on machines for someone starting out. Two whole-body sessions take turns, so every muscle is trained each time you go and no single day is long.
        </Body>

        <View style={{ gap: space.sm }}>
          <H3>Training days</H3>
          <ChipRow>
            {DAY_SHORT.map((name, i) => (
              <Chip key={name} label={name} active={days.includes(i + 1)} onPress={() => toggle(i + 1)} />
            ))}
          </ChipRow>
          <Small>{fits ? `${days.length} days a week. Leave a day between sessions if you can.` : 'Pick two or three days.'}</Small>
        </View>

        <SessionCard session={a} />
        <SessionCard session={b} />
        {gym ? <Small>Built from the machines in your gym. A machine your gym does not have is left out or replaced by one that does the same job.</Small> : null}
        {care.length ? <Small>Machines that load what you said needs care are left out or replaced as well.</Small> : null}

        <View style={{ gap: space.sm }}>
          <H3>How it grows</H3>
          <Card style={{ gap: space.sm }}>
            <Small>Weeks 1 and 2: two sets of each exercise, to learn the movements.</Small>
            <Small>Weeks 3 to 5: three sets.</Small>
            <Small>Weeks 6 to 8: three sets, and one more exercise in each session.</Small>
            <Small>Every week: when all your sets of an exercise reach the top of its rep range, the app raises its weight for next time.</Small>
          </Card>
        </View>

        <Platform>
          {ahead > 0 ? (
            <>
              <H2>Programme is running</H2>
              <Body>
                {ahead} session{ahead === 1 ? '' : 's'} still ahead in your weeks. Starting again replaces them with a fresh eight weeks from today.
              </Body>
              <Button title="Start again from today" onPress={place} loading={busy} disabled={!fits || !enough} />
              <Button title="Remove from my weeks" variant="danger" onPress={remove} disabled={busy} />
            </>
          ) : (
            <>
              <H2>{fits ? `${WEEKS} weeks, ${days.length} days a week` : `${WEEKS} weeks`}</H2>
              <Body>{enough ? 'Each session is written into its day. You can change any day afterwards, and days you have already planned are left alone.' : 'Your gym has too few of these machines for the programme. Add machines to your gym on the Scan tab, or plan your days yourself.'}</Body>
              <Button title="Put it in my weeks" onPress={place} loading={busy} disabled={!fits || !enough} />
            </>
          )}
        </Platform>
      </ScrollView>
    </Screen>
  );
}

function SessionCard({ session }: { session: Session }) {
  return (
    <View style={{ gap: space.sm }}>
      <H3>Session {session.name}</H3>
      <Card style={{ gap: space.sm }}>
        {session.slots.length === 0 ? <Small>Your gym has none of the machines this session uses.</Small> : null}
        {session.slots.map((s) => (
          <Row key={s.machineId} style={{ justifyContent: 'space-between' }}>
            <Body style={{ flex: 1 }}>{MACHINE_BY_ID[s.machineId].name}</Body>
            <Label>{s.does}</Label>
          </Row>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
});
