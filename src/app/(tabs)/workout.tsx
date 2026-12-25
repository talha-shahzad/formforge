import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSQLiteContext } from 'expo-sqlite';
import { MachinePicker } from '@/components/MachinePicker';
import { RestTimer } from '@/components/RestTimer';
import { SwapSheet } from '@/components/SwapSheet';
import { Body, Button, Card, Cells, Empty, H2, H3, Label, LinkText, Num, Pill, Platform, Row, Screen, ScreenTitle, Small } from '@/components/ui';
import { WayThumb } from '@/components/WayRow';
import { WeekStrip } from '@/components/WeekStrip';
import { exerciseTitle, variationsFor } from '@/data/catalog';
import { wayOf, type Way } from '@/data/groups';
import { MACHINE_BY_ID } from '@/data/machines';
import { nextSet } from '@/lib/active-workout';
import { deleteSet, finishSession, getOpenSession, getRecentSets, getSetsForMachine, getSetsForSession, setSessionPlan, startSession, type SessionRow, type SetRow } from '@/lib/db';
import { formatTime, kg, minutesSince, setText, thousands } from '@/lib/format';
import { loadProfile, profileSummary, type Profile } from '@/lib/profile';
import { programmeAhead, programmeInfo, useRun, weekOfRun, WEEKS } from '@/lib/programme';
import { weekLine } from '@/lib/progress';
import { loadReminder, reminderSummary, type Reminder } from '@/lib/reminders';
import { addDays, copyLastWeek, dateKey, loadDayPlans, mondayOf, setsPerDay, toWorkout, weekOf, type DayPlan } from '@/lib/week';
import { itemKey, setsDone, swapItem, type PlanItem, type WorkoutPlan } from '@/lib/workout-builder';
import { colors, radius, space } from '@/theme';

export default function WorkoutScreen() {
  const db = useSQLiteContext();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [sets, setSets] = useState<SetRow[]>([]);
  const [picker, setPicker] = useState(false);
  const [swapping, setSwapping] = useState<PlanItem | null>(null);
  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  // The week on show (by its Monday), its plans with the week before (for "copy last week"), and the sets logged on each of its days.
  const [monday, setMonday] = useState(() => mondayOf(dateKey(new Date())));
  const [plans, setPlans] = useState<Record<string, DayPlan>>({});
  const [done, setDone] = useState<Record<string, number>>({});
  const [todayPlan, setTodayPlan] = useState<DayPlan | null>(null);
  const [ahead, setAhead] = useState(0);
  const run = useRun();
  // The time is state, not a call to the clock during render: the React Compiler reuses anything whose inputs have not changed, so a bare Date.now() would be read once and never again.
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(async () => {
    const open = await getOpenSession(db);
    setSession(open);
    setSets(open ? await getSetsForSession(db, open.id) : []);
    setReminder(await loadReminder(db));
    setProfile(await loadProfile(db));
    const day = dateKey(new Date());
    const [week, logged, mine, left] = await Promise.all([loadDayPlans(db, addDays(monday, -7), addDays(monday, 6)), setsPerDay(db, addDays(monday, -7), addDays(monday, 6)), loadDayPlans(db, day, day), programmeAhead(db, day)]);
    setPlans(week);
    setDone(logged);
    setTodayPlan(mine[day] ?? null);
    setAhead(left.length);
  }, [db, monday]);

  useFocusEffect(
    useCallback(() => {
      refresh();
      setNow(Date.now());
      const t = setInterval(() => setNow(Date.now()), 30_000);
      return () => clearInterval(t);
    }, [refresh])
  );

  const plan = useMemo<WorkoutPlan | null>(() => {
    if (!session?.plan) return null;
    try {
      return JSON.parse(session.plan) as WorkoutPlan;
    } catch {
      return null;
    }
  }, [session]);

  const grouped = useMemo(() => {
    // One group per exercise: the same machine can appear twice if two exercises were done on it.
    const map = new Map<string, SetRow[]>();
    for (const s of sets) {
      const key = `${s.machine_id}|${s.variation_id ?? ''}`;
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return [...map.values()];
  }, [sets]);

  const volume = sets.reduce((a, s) => a + s.weight * s.reps, 0);
  const next = useMemo(() => nextSet(plan, sets), [plan, sets]);

  const openMachine = (machineId: string, variationId?: string | null) =>
    router.push({ pathname: '/machine/[id]', params: variationId ? { id: machineId, v: variationId } : { id: machineId } });

  const finish = () => {
    if (!session) return;
    const done = async () => {
      await finishSession(db, session.id);
      await refresh();
      if (sets.length) router.navigate('/(tabs)/history');
    };
    if (sets.length) {
      Alert.alert('Finish this workout?', `${sets.length} set${sets.length === 1 ? "" : "s"} and ${thousands(volume)} kg lifted. It moves to History.`, [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Finish workout', onPress: done },
      ]);
    } else {
      Alert.alert('Discard this workout?', 'Nothing has been logged in it.', [
        { text: 'Keep it open', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: done },
      ]);
    }
  };

  // Puts another way of doing the movement into the plan in place of one not yet started, with a target from that exercise's own history.
  const swap = async (item: PlanItem, way: Way) => {
    if (!session || !plan) return;
    const main = variationsFor(way.machineId)[0]?.id;
    const past = (await getSetsForMachine(db, way.machineId)).filter((s) => (s.variation_id ?? main) === way.variation.id);
    await setSessionPlan(db, session.id, { ...plan, items: plan.items.map((x) => (x === item ? swapItem(item, way, past) : x)) });
    await refresh();
  };

  const today = dateKey(new Date(now));
  const shown = weekOf(monday);
  // An empty week that is not over yet can be filled from the week before it.
  const canCopy = !shown.some((d) => plans[d]) && weekOf(addDays(monday, -7)).some((d) => plans[d]) && shown[6] >= today;

  const startToday = async () => {
    if (!todayPlan) return;
    const recent = await getRecentSets(db, Date.now() - 60 * 86_400_000);
    await startSession(db, todayPlan.title, toWorkout(todayPlan, recent));
    await refresh();
  };

  /** The week planner: the seven days, a way to fill an empty week, and the way in to the beginner programme. */
  const week = (
    <View style={{ gap: space.md }}>
      <WeekStrip monday={monday} today={today} plans={plans} done={done} onOpen={(date) => router.push({ pathname: '/day/[date]', params: { date } })} onShift={(w) => setMonday((m) => addDays(m, w * 7))} />
      <Small>{weekLine(shown.filter((d) => done[d]).length, weekOf(addDays(monday, -7)).filter((d) => done[d]).length, shown.includes(today))}</Small>
      {canCopy ? (
        <Button
          title="Copy last week"
          small
          variant="secondary"
          onPress={async () => {
            await copyLastWeek(db, monday);
            await refresh();
          }}
        />
      ) : null}
      <Card style={styles.reminder}>
        <Ionicons name="calendar-outline" size={22} color={ahead ? colors.text : colors.faint} />
        <View style={{ flex: 1 }}>
          <H3>Programmes</H3>
          <Small>
            {ahead
              ? `${run ? programmeInfo(run.id).name : programmeInfo('gym').name}${run ? ` · week ${weekOfRun(run, today) ?? 1} of ${WEEKS}` : ''}: ${ahead} session${ahead === 1 ? '' : 's'} ahead in your weeks.`
              : 'Eight weeks that tell you what to do each day, and the weight or reps for each week: Beginner at the gym, or Women at home with no equipment.'}
          </Small>
        </View>
        <LinkText title={ahead ? 'Change' : 'See'} onPress={() => router.push('/programme')} />
      </Card>
    </View>
  );

  const removeSet = (setId: number) =>
    Alert.alert('Delete this set?', 'It is removed from the workout and from your history.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete set', style: 'destructive', onPress: async () => { await deleteSet(db, setId); refresh(); } },
    ]);

  if (!session) {
    return (
      <Screen shield>
        <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
          <ScreenTitle title="Workout" />
          <View style={styles.body}>
            {todayPlan ? (
              <Platform>
                <H2>{todayPlan.title}</H2>
                <Body>
                  Planned for today: {todayPlan.items.length} exercise{todayPlan.items.length === 1 ? '' : 's'}.{' '}
                  {todayPlan.from === 'programme' && todayPlan.items.every((i) => MACHINE_BY_ID[i.machineId]?.load === 'body') ? 'Sets and reps come from your programme.' : 'Weights are set from your last workouts when you start.'}
                </Body>
                <Button title="Start today's workout" arrow onPress={startToday} />
                <Button title="Build a different one" variant="secondary" onPress={() => router.push('/workout/plan')} />
              </Platform>
            ) : (
              <Platform>
                <H2>No workout running</H2>
                <Body>The builder picks exercises for the muscles that have recovered, from your gym's machines or from only what you have: dumbbells, a barbell, or no equipment at all. Or start empty and log as you go.</Body>
                <Button title="Build a workout" arrow onPress={() => router.push('/workout/plan')} />
                <Button
                  title="Start empty workout"
                  variant="secondary"
                  onPress={async () => {
                    await startSession(db);
                    await refresh();
                  }}
                />
              </Platform>
            )}
            <Small>Logging a set from any exercise page also starts a workout.</Small>
            {week}
            <ReminderRow reminder={reminder} />
            <ProfileRow profile={profile} />
            <WordsRow />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen shield>
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <ScreenTitle title="Workout" />
        <View style={styles.body}>
          <Platform>
            <View style={{ gap: 2 }}>
              <H2 numberOfLines={2}>{plan ? plan.title : session.title ?? 'Open workout'}</H2>
              <Label>In progress · {minutesSince(session.started_at, now)} min</Label>
            </View>
            <Cells
              flex={[0.8, 1.4, 1]}
              items={[
                { label: 'Sets', value: String(sets.length) },
                { label: 'Volume', value: `${thousands(volume)} kg` },
                { label: 'Exercises', value: String(grouped.length) },
              ]}
            />
            {next ? <Button title="Log next set" detail={next.name} arrow onPress={() => openMachine(next.machineId, next.variationId)} /> : null}
            <Button title={next ? 'Add another exercise' : 'Choose an exercise'} variant={next ? 'secondary' : 'primary'} arrow={!next} onPress={() => setPicker(true)} />
            <RestTimer />
          </Platform>

          {plan ? (
            <View style={{ gap: space.sm }}>
              <H3>Plan</H3>
              {plan.items.map((item) => {
                const way = wayOf(item.machineId, item.variationId);
                if (!way) return null;
                const done = setsDone(item, sets);
                const complete = done >= item.sets;
                return (
                  <Pressable
                    key={itemKey(item)}
                    onPress={() => openMachine(item.machineId, item.variationId)}
                    accessibilityRole="button"
                    android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
                    style={({ pressed }) => [styles.planItem, pressed && { opacity: 0.82 }]}>
                    <WayThumb way={way} width={78} height={54} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <H3 numberOfLines={2}>{exerciseTitle(item.machineId, item.variationId).title}</H3>
                      <Small numberOfLines={2}>
                        {item.sets} sets of {item.reps}
                        {item.weight ? ` at ${kg(item.weight)}` : ''} · {item.why}
                      </Small>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: space.sm }}>
                      <Row gap={6}>
                        {/* A finished exercise stays in the plan, marked done. */}
                        {complete ? <Ionicons name="checkmark-sharp" size={20} color={colors.good} accessibilityLabel="Done" /> : null}
                        <Pill text={`${Math.min(done, item.sets)} of ${item.sets}`} tone={complete ? 'good' : 'muted'} />
                      </Row>
                      {/* Until its first set is logged, an exercise can be traded for the same movement with other equipment. */}
                      {done === 0 ? <LinkText title="Swap" onPress={() => setSwapping(item)} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <View style={{ gap: space.sm }}>
            <H3>Logged sets</H3>
            {grouped.length === 0 ? (
              <Empty title="Nothing logged yet" hint="Open an exercise above and log your first set." />
            ) : (
              grouped.map((list) => {
                const { machine_id: machineId, variation_id: variationId } = list[0];
                const cardio = MACHINE_BY_ID[machineId]?.load === 'cardio';
                const label = exerciseTitle(machineId, variationId);
                return (
                  <Card key={`${machineId}|${variationId ?? ''}`} style={{ paddingBottom: space.xs }}>
                    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: space.sm }}>
                      <View style={{ flex: 1 }}>
                        <H3>{label.title}</H3>
                        {label.on ? <Small>{label.on}</Small> : null}
                      </View>
                      <LinkText title="Open" onPress={() => openMachine(machineId, variationId)} />
                    </Row>
                    {list.map((s, i) => (
                      <View key={s.id} style={styles.setRow}>
                        <Label style={{ width: 22 }}>{i + 1}</Label>
                        <Num style={{ flex: 1, fontSize: 22, lineHeight: 26 }} numberOfLines={1}>
                          {setText(s, cardio)}
                        </Num>
                        {s.rpe ? <Label>RPE {s.rpe}</Label> : null}
                        <Label style={{ width: 78, textAlign: 'right' }}>{formatTime(s.created_at)}</Label>
                        <LinkText title="Delete" tone="danger" onPress={() => removeSet(s.id)} />
                      </View>
                    ))}
                  </Card>
                );
              })
            )}
          </View>

          <Button title={sets.length ? 'Finish workout' : 'Discard workout'} variant={sets.length ? 'secondary' : 'ghost'} onPress={finish} />
          {week}
          <ReminderRow reminder={reminder} />
          <ProfileRow profile={profile} />
          <WordsRow />
        </View>
      </ScrollView>

      <MachinePicker visible={picker} onClose={() => setPicker(false)} onPick={(id) => { setPicker(false); openMachine(id); }} />
      <SwapSheet
        item={swapping}
        onClose={() => setSwapping(null)}
        onPick={(way) => {
          const item = swapping;
          setSwapping(null);
          if (item) swap(item, way);
        }}
      />
    </Screen>
  );
}

/** The gym reminder at a glance, with the way in to change it. */
function ReminderRow({ reminder }: { reminder: Reminder | null }) {
  if (!reminder) return null;
  return (
    <Card style={styles.reminder}>
      <Ionicons name={reminder.enabled ? 'notifications' : 'notifications-off-outline'} size={22} color={reminder.enabled ? colors.text : colors.faint} />
      <View style={{ flex: 1 }}>
        <H3>Gym reminder</H3>
        <Small>{reminder.enabled ? reminderSummary(reminder) : 'Off. Get a nudge at the time you train.'}</Small>
      </View>
      <LinkText title={reminder.enabled ? 'Change' : 'Set'} onPress={() => router.push('/reminder')} />
    </Card>
  );
}

/** The way in to the gym words, for anyone who meets one they do not know. */
function WordsRow() {
  return (
    <Card style={styles.reminder}>
      <Ionicons name="book-outline" size={22} color={colors.text} />
      <View style={{ flex: 1 }}>
        <H3>Gym words</H3>
        <Small>Set, rep, pin, effort and the rest, each in a sentence.</Small>
      </View>
      <LinkText title="Open" onPress={() => router.push('/words')} />
    </Card>
  );
}

/** What the app has been told about you, with the way in to change it. */
function ProfileRow({ profile }: { profile: Profile | null }) {
  return (
    <Card style={styles.reminder}>
      <Ionicons name="person-outline" size={22} color={profile ? colors.text : colors.faint} />
      <View style={{ flex: 1 }}>
        <H3>About you</H3>
        <Small>{profile ? profileSummary(profile) : 'Not set. Five short questions, so the app explains as much as you need.'}</Small>
      </View>
      <LinkText title={profile ? 'Change' : 'Set'} onPress={() => router.push('/setup')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  reminder: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  body: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xl },
  planItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.sm, overflow: 'hidden' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48, borderTopWidth: 1, borderColor: colors.border },
});
