import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ExercisePicker } from '@/components/ExercisePicker';
import { MachinePicker } from '@/components/MachinePicker';
import { WayThumb } from '@/components/WayRow';
import { Body, Button, Card, Chip, ChipRow, H2, H3, LinkText, Pill, Platform, Row, Screen, Small } from '@/components/ui';
import { exerciseTitle, variationsFor } from '@/data/catalog';
import type { CareArea } from '@/data/gentle';
import { wayOf } from '@/data/groups';
import { MACHINE_BY_ID, MACHINES } from '@/data/machines';
import { getActiveGym, getMachineLastTrained, getOpenSession, getRecentSets, startSession, type SetRow } from '@/lib/db';
import { kg } from '@/lib/format';
import { loadProfile } from '@/lib/profile';
import { computeRecovery } from '@/lib/recovery';
import { clearDay, dateKey, dayLabel, doneOn, fromWorkout, loadDayPlans, newItem, sameItem, saveDayPlan, toWorkout, type DayItem, type DayPlan, type DoneExercise } from '@/lib/week';
import { buildWorkout, historyByItem, type Focus } from '@/lib/workout-builder';
import { colors, radius, space } from '@/theme';

const FOCUSES: { id: Focus; label: string }[] = [
  { id: 'auto', label: 'Whatever has recovered' },
  { id: 'push', label: 'Push' },
  { id: 'pull', label: 'Pull' },
  { id: 'legs', label: 'Legs' },
  { id: 'full', label: 'Full body' },
  { id: 'core', label: 'Core' },
];

/**
 * One calendar day: what is planned for it, and what was done on it. The plan belongs to this date
 * alone, so changing it here changes no other day and no other week.
 */
export default function DayScreen() {
  const { date = '' } = useLocalSearchParams<{ date: string }>();
  const db = useSQLiteContext();
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [done, setDone] = useState<DoneExercise[]>([]);
  const [recent, setRecent] = useState<SetRow[]>([]);
  const [lastTrained, setLastTrained] = useState<Record<string, number>>({});
  const [gym, setGym] = useState<string[] | null>(null);
  const [home, setHome] = useState(false);
  const [care, setCare] = useState<CareArea[]>([]);
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const [focus, setFocus] = useState<Focus>('auto');
  const [picking, setPicking] = useState(false);
  // A station with several exercises: which one of them goes into the plan.
  const [station, setStation] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [plans, did, sets, lt, g, profile, session] = await Promise.all([
      loadDayPlans(db, date, date),
      doneOn(db, date),
      getRecentSets(db, Date.now() - 60 * 86_400_000),
      getMachineLastTrained(db),
      getActiveGym(db),
      loadProfile(db),
      getOpenSession(db),
    ]);
    setPlan(plans[date] ?? null);
    setDone(did);
    setRecent(sets);
    setLastTrained(lt);
    setGym(g ? (JSON.parse(g.machine_ids) as string[]) : null);
    setHome(profile?.place === 'home');
    setCare(profile?.care ?? []);
    setOpen(!!session);
    setToday(dateKey(new Date()));
  }, [db, date]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const isToday = date === today;
  const past = date < today;
  const store = async (next: DayPlan) => {
    await saveDayPlan(db, date, next);
    setPlan(next.items.length ? next : null);
  };

  const draft = async () => {
    const built = buildWorkout({
      available: gym ?? MACHINES.map((m) => m.id),
      kit: home ? ['bodyweight'] : undefined,
      recovery: computeRecovery(recent),
      history: historyByItem(recent),
      lastTrained,
      focus,
      care,
    });
    if (!built.items.length) {
      Alert.alert('Nothing fits', home ? 'No exercise without equipment fits that choice. Try another, or choose the exercises yourself.' : 'None of your gym’s machines fits that choice. Try another, or choose the exercises yourself.');
      return;
    }
    await store(fromWorkout(built));
  };

  const add = async (machineId: string, variationId?: string | null) => {
    const item = newItem(machineId, variationId);
    if (!item) return;
    const base: DayPlan = plan ?? { title: 'Workout', items: [], from: 'you' };
    if (base.items.some((x) => sameItem(x, item))) return;
    // A day you change is yours from then on: the programme no longer replaces it.
    await store({ ...base, from: 'you', items: [...base.items, item] });
  };

  const change = (item: DayItem, next: DayItem | null) => {
    if (!plan) return;
    store({ ...plan, from: 'you', items: plan.items.flatMap((x) => (x === item ? (next ? [next] : []) : [x])) });
  };

  const start = async () => {
    if (!plan) return;
    await startSession(db, plan.title, toWorkout(plan, recent));
    router.navigate('/(tabs)/workout');
  };

  const clear = () =>
    Alert.alert('Clear this day?', 'Its plan is removed. Other days and other weeks stay as they are.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Clear day', style: 'destructive', onPress: async () => { await clearDay(db, date); setPlan(null); } },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: dayLabel(date).toUpperCase() }} />
      <ScrollView contentContainerStyle={styles.page}>
        {plan && !past ? (
          <Platform>
            <H2>{plan.title}</H2>
            <Body>
              {plan.items.length} exercise{plan.items.length === 1 ? '' : 's'} planned{isToday ? ' for today' : ''}. Weights are set from your last workouts when you start.
            </Body>
            {isToday ? (
              open ? (
                <>
                  <Small>A workout is already in progress. Finish it before starting this one.</Small>
                  <Button title="Open workout" arrow onPress={() => router.navigate('/(tabs)/workout')} />
                </>
              ) : (
                <Button title="Start this workout" arrow onPress={start} />
              )
            ) : (
              <Small>It will be waiting on the Workout tab on the day.</Small>
            )}
          </Platform>
        ) : !plan && !past ? (
          <Platform>
            <H2>Nothing planned</H2>
            <Body>Say what to train and the app drafts the day from {home ? 'exercises that need no equipment' : gym ? 'your gym’s machines' : 'the machines in the library'}. You can change every exercise afterwards.</Body>
            <Button title="Draft this day" onPress={draft} />
            <Button title="Choose exercises myself" variant="secondary" onPress={() => setPicking(true)} />
          </Platform>
        ) : null}

        {!plan && !past ? (
          <View style={{ gap: space.sm }}>
            <H3>What to train</H3>
            <ChipRow>
              {FOCUSES.map((f) => (
                <Chip key={f.id} label={f.label} active={focus === f.id} onPress={() => setFocus(f.id)} />
              ))}
            </ChipRow>
          </View>
        ) : null}

        {done.length ? (
          <View style={{ gap: space.sm }}>
            <H3>{isToday ? 'Done so far' : 'What you did'}</H3>
            {done.map((d) => {
              const label = exerciseTitle(d.machineId, d.variationId);
              const cardio = MACHINE_BY_ID[d.machineId]?.load === 'cardio';
              const best = cardio ? `${d.best.reps} min` : d.best.weight > 0 ? `${kg(d.best.weight)} × ${d.best.reps}` : `${d.best.reps} reps`;
              return (
                <Card key={`${d.machineId}|${d.variationId ?? ''}`} style={styles.did}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <H3 numberOfLines={2}>{label.title}</H3>
                    <Small>
                      {d.sets} set{d.sets === 1 ? '' : 's'} · best {best}
                    </Small>
                  </View>
                  {cardio ? null : d.change == null ? <Pill text="First time" tone="muted" /> : d.change > 0 ? <Pill text={`+${kg(d.change)}`} tone="good" /> : d.change < 0 ? <Pill text={`−${kg(-d.change)}`} tone="warn" /> : <Pill text="Same weight" tone="muted" />}
                </Card>
              );
            })}
            <Small>The change is in the heaviest set, compared with the last day you did the same exercise.</Small>
          </View>
        ) : past && !plan ? (
          <Card>
            <Small>Nothing was planned or logged on this day.</Small>
          </Card>
        ) : null}

        {plan ? (
          <View style={{ gap: space.sm }}>
            <H3>{past ? 'What was planned' : 'Exercises'}</H3>
            {plan.items.map((item) => {
              const way = wayOf(item.machineId, item.variationId);
              const cardio = MACHINE_BY_ID[item.machineId]?.load === 'cardio';
              return (
                <View key={`${item.machineId}|${item.variationId ?? ''}`} style={styles.item}>
                  {way ? <WayThumb way={way} width={78} height={54} /> : null}
                  <View style={{ flex: 1, gap: 2 }}>
                    <H3 numberOfLines={2}>{exerciseTitle(item.machineId, item.variationId).title}</H3>
                    <Small>{cardio ? 'By time' : `${item.sets} sets of up to ${item.reps}`}</Small>
                  </View>
                  {past ? null : (
                    <View style={{ alignItems: 'flex-end' }}>
                      {/* Two, three or four sets, in turn. */}
                      {cardio ? null : <LinkText title={`${item.sets} sets`} onPress={() => change(item, { ...item, sets: item.sets >= 4 ? 2 : item.sets + 1 })} />}
                      <LinkText title="Remove" tone="danger" onPress={() => change(item, null)} />
                    </View>
                  )}
                </View>
              );
            })}
            {past ? null : (
              <>
                <Small>Press the number of sets to change it. Open an exercise from the Library to read how it is done.</Small>
                <Button title="Add an exercise" variant="secondary" onPress={() => setPicking(true)} />
                <Row style={{ justifyContent: 'space-between' }}>
                  <Small style={{ flex: 1 }}>{plan.from === 'programme' ? 'From the beginner programme.' : plan.from === 'copy' ? 'Copied from the week before.' : 'Planned by you.'}</Small>
                  <LinkText title="Clear this day" tone="danger" onPress={clear} />
                </Row>
              </>
            )}
          </View>
        ) : null}
      </ScrollView>

      <MachinePicker
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={(id) => {
          setPicking(false);
          // A station with several exercises asks which one; a single machine is added as it is.
          if (variationsFor(id).length > 1) setStation(id);
          else add(id);
        }}
      />
      <ExercisePicker
        visible={station != null}
        title={station ? (MACHINE_BY_ID[station]?.name ?? '') : ''}
        variations={station ? variationsFor(station) : []}
        onClose={() => setStation(null)}
        onPick={(pick) => {
          const id = station;
          setStation(null);
          if (id) add(id, pick);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  did: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.sm },
});
