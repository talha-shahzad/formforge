import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Body, Button, Card, Cells, Chip, ChipRow, H2, H3, Label, Platform, Row, Screen, Segments, Small } from '@/components/ui';
import { exerciseTitle } from '@/data/catalog';
import type { CareArea } from '@/data/gentle';
import { MACHINE_BY_ID, type Machine } from '@/data/machines';
import { getActiveGym, getRecentSets, type SetRow } from '@/lib/db';
import { forecastWeights, milestones, targetFor, type Forecast } from '@/lib/forecast';
import { loadProfile } from '@/lib/profile';
import {
  buildProgramme,
  HOME_KITS,
  HOME_NOTES,
  homeWeightText,
  homeSchedule,
  loadRun,
  PROGRAMMES,
  programmeAhead,
  programmeInfo,
  removeProgramme,
  sessionFor,
  startProgramme,
  weekOfRun,
  WEEKS,
  type HomeKit,
  type ProgrammeId,
  type Run,
  type SessionItem,
} from '@/lib/programme';
import { dateKey, DAY_SHORT } from '@/lib/week';
import { historyByItem, itemKey } from '@/lib/workout-builder';
import { colors, space } from '@/theme';

/** Monday, Wednesday, Friday: a day of rest after each session. */
const DEFAULT_DAYS = [1, 3, 5];
const HOME_STAGES = [
  { week: 1, label: 'Weeks 1–2' },
  { week: 3, label: 'Weeks 3–4' },
  { week: 5, label: 'Weeks 5–6' },
  { week: 7, label: 'Weeks 7–8' },
];

/**
 * The programmes, one tab per category: Beginner at the gym, and Women at home with no equipment.
 * Each shows its two sessions with what to do in the weeks ahead (the weight and reps at the gym; the
 * version, sets and reps at home) and fills eight weeks of the calendar when started.
 */
export default function ProgrammeScreen() {
  const db = useSQLiteContext();
  // `id` opens on one programme: the one the start page recommended.
  const { id: asked } = useLocalSearchParams<{ id?: string }>();
  const [chosen, setChosen] = useState<ProgrammeId | null>(PROGRAMMES.some((p) => p.id === asked) ? (asked as ProgrammeId) : null);
  const [days, setDays] = useState<number[]>(DEFAULT_DAYS);
  const [kit, setKit] = useState<HomeKit>('none');
  const [gym, setGym] = useState<string[] | null>(null);
  const [ahead, setAhead] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const [care, setCare] = useState<CareArea[]>([]);
  const [home, setHome] = useState(false);
  const [recent, setRecent] = useState<SetRow[]>([]);
  const [busy, setBusy] = useState(false);
  const today = dateKey(new Date());

  const refresh = useCallback(async () => {
    const [g, left, profile, r, sets] = await Promise.all([getActiveGym(db), programmeAhead(db), loadProfile(db), loadRun(db), getRecentSets(db, Date.now() - 180 * 86_400_000)]);
    setCare(profile?.care ?? []);
    setHome(profile?.place === 'home');
    setGym(g ? (JSON.parse(g.machine_ids) as string[]) : null);
    setAhead(left.length);
    // A programme started before the app remembered which one it was is the gym programme.
    setRun(r ?? (left.length ? { id: 'gym', start: '', days: DEFAULT_DAYS, kit: 'none' } : null));
    setRecent(sets);
    if (r) {
      setDays(r.days);
      setKit(r.kit);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  // Opens on the programme that is running, else the one that suits where you train.
  const id: ProgrammeId = chosen ?? run?.id ?? (home ? 'women_home' : 'gym');
  const info = programmeInfo(id);
  const runningThis = !!run && run.id === id && ahead > 0;
  const week = runningThis && run.start ? (weekOfRun(run, today) ?? 1) : 1;
  // Before it starts, the home programme is shown by its two-week stages, where its numbers change.
  const shown = id === 'women_home' && !(runningThis && run?.start) ? HOME_STAGES : milestones(week, runningThis && !!run?.start);

  const toggle = (day: number) => setDays((d) => (d.includes(day) ? d.filter((x) => x !== day) : [...d, day]));
  const fits = days.length >= info.minDays && days.length <= info.maxDays;
  // The fullest version of each session, so the page shows everything the programme will ask for.
  const a = sessionFor(id, 'A', WEEKS, gym, care, kit);
  const b = sessionFor(id, 'B', WEEKS, gym, care, kit);
  const enough = a.items.length >= 3 && b.items.length >= 3;

  // Gym: each machine's visits from now on, in order, then the weights they lead to.
  const forecasts = ((): Record<string, Forecast> => {
    if (id !== 'gym') return {};
    const start = runningThis && run?.start ? run.start : today;
    const plan = buildProgramme('gym', runningThis && run ? run.days : days.length ? days : DEFAULT_DAYS, gym, start, care).filter((p) => p.date >= today);
    const visits: Record<string, number[]> = {};
    for (const p of plan) for (const item of p.plan.items) (visits[item.machineId] ??= []).push(p.week);
    const history = historyByItem(recent);
    const out: Record<string, Forecast> = {};
    for (const machineId of Object.keys(visits)) out[machineId] = forecastWeights(MACHINE_BY_ID[machineId], history[itemKey({ machineId, variationId: null })] ?? [], visits[machineId]);
    return out;
  })();
  const anyGuess = Object.values(forecasts).some((f) => f.guess);

  const place = async () => {
    setBusy(true);
    const { placed, kept } = await startProgramme(db, id, days, gym, care, kit);
    setBusy(false);
    await refresh();
    Alert.alert(
      'Programme added',
      `${placed} session${placed === 1 ? '' : 's'} over ${WEEKS} weeks are now in your weeks.${kept ? ` ${kept} day${kept === 1 ? ' was' : 's were'} left alone because you had already planned ${kept === 1 ? 'it' : 'them'}.` : ''}`,
      [{ text: 'See my week', onPress: () => router.navigate('/(tabs)/workout') }]
    );
  };

  const remove = () =>
    Alert.alert('Remove the programme?', `Its ${ahead} remaining session${ahead === 1 ? '' : 's'} are taken out of your weeks. Days you planned yourself and workouts already done stay.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await removeProgramme(db);
          await refresh();
        },
      },
    ]);

  const open = (item: SessionItem) => router.push({ pathname: '/machine/[id]', params: item.variationId ? { id: item.machineId, v: item.variationId } : { id: item.machineId } });
  const other = run && run.id !== id && ahead > 0 ? programmeInfo(run.id) : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        {/* The category first; everything under it is that programme. */}
        <Segments options={PROGRAMMES.map((p) => ({ id: p.id, label: p.name }))} value={id} onChange={setChosen} />
        <Body>{info.summary}</Body>

        <View style={{ gap: space.sm }}>
          <H3>Training days</H3>
          <ChipRow>
            {DAY_SHORT.map((name, i) => (
              <Chip key={name} label={name} active={days.includes(i + 1)} onPress={() => toggle(i + 1)} />
            ))}
          </ChipRow>
          <Small>{fits ? `${days.length} days a week. Leave a day between sessions if you can.` : info.minDays === info.maxDays - 1 ? `Pick ${info.minDays} or ${info.maxDays} days.` : `Pick ${info.minDays} to ${info.maxDays} days.`}</Small>
        </View>

        {id === 'women_home' ? (
          <View style={{ gap: space.sm }}>
            <H3>Weights at home</H3>
            <ChipRow>
              {HOME_KITS.map((k) => (
                <Chip key={k.id} label={k.label} active={kit === k.id} onPress={() => setKit(k.id)} />
              ))}
            </ChipRow>
            <Small>{HOME_KITS.find((k) => k.id === kit)!.effect}</Small>
          </View>
        ) : null}

        {id === 'gym' ? (
          <Small>
            Each exercise shows the weight in kg × the reps for each set{runningThis ? ', from where you are now' : ''}.{' '}
            {anyGuess ? 'Where you have no history yet, the first weight is a light guess: if it felt easy, the next figures move up after your first session. ' : ''}
            Every figure is worked out again from what you log, so a missed rep simply moves the plan back.
          </Small>
        ) : (
          <Small>
            Each exercise shows sets × reps{kit !== 'none' ? ', or with a weight, the kg × reps of each set' : ''}{runningThis ? ', from where you are now' : ''}. Press an exercise for its photos and steps.
          </Small>
        )}

        {(['A', 'B'] as const).map((name) => (
          <View key={name} style={{ gap: space.sm }}>
            <H3>Session {name}</H3>
            <Card style={{ gap: space.lg }}>
              {id === 'gym' ? (
                (name === 'A' ? a : b).items.length === 0 ? (
                  <Small>Your gym has none of the machines this session uses.</Small>
                ) : (
                  (name === 'A' ? a : b).items.map((item) => <GymRow key={item.machineId} item={item} forecast={forecasts[item.machineId]} shown={shown} fromWeek={firstWeekOf(name, item.machineId, gym, care)} onPress={() => open(item)} />)
                )
              ) : (
                homeSchedule(name, care, kit).map((row) => <HomeRow key={row.does} weeks={row.weeks} shown={shown} current={week} onOpen={open} />)
              )}
            </Card>
          </View>
        ))}
        {id === 'gym' && gym ? <Small>Built from the machines in your gym. A machine your gym does not have is left out or replaced by one that does the same job.</Small> : null}
        {care.length ? <Small>{id === 'gym' ? 'Machines' : 'Exercises'} that load what you said needs care are left out{id === 'gym' ? ' or replaced' : ''}.</Small> : null}

        <View style={{ gap: space.sm }}>
          <H3>How it grows</H3>
          <Card style={{ gap: space.sm }}>
            {info.grows.map((line) => (
              <Small key={line}>{line}</Small>
            ))}
          </Card>
        </View>

        <Platform>
          {runningThis ? (
            <>
              <H2>{run?.start ? `Week ${week} of ${WEEKS}` : 'Programme is running'}</H2>
              <Body>
                {ahead} session{ahead === 1 ? '' : 's'} still ahead in your weeks. Starting again replaces them with a fresh eight weeks from today.
                {id === 'women_home' && run && kit !== run.kit ? ' Your weeks still use the earlier choice of weights: start again to use this one.' : ''}
              </Body>
              <Button title="Start again from today" onPress={place} loading={busy} disabled={!fits || !enough} />
              <Button title="Remove from my weeks" variant="danger" onPress={remove} disabled={busy} />
            </>
          ) : (
            <>
              <H2>{fits ? `${WEEKS} weeks, ${days.length} days a week` : `${WEEKS} weeks`}</H2>
              <Body>
                {!enough
                  ? 'Your gym has too few of these machines for the programme. Add machines to your gym on the Scan tab, or plan your days yourself.'
                  : other
                    ? `${other.name} is running. Starting this one takes its ${ahead} remaining session${ahead === 1 ? '' : 's'} out of your weeks.`
                    : 'Each session is written into its day. You can change any day afterwards, and days you have already planned are left alone.'}
              </Body>
              <Button title={other ? 'Switch to this programme' : 'Put it in my weeks'} onPress={place} loading={busy} disabled={!fits || !enough} />
            </>
          )}
        </Platform>
      </ScrollView>
    </Screen>
  );
}

/** The first week a gym machine appears in a session: calves and curls join in week 6. */
function firstWeekOf(name: 'A' | 'B', machineId: string, gym: string[] | null, care: CareArea[]) {
  for (let w = 1; w <= WEEKS; w++) if (sessionFor('gym', name, w, gym, care).items.some((i) => i.machineId === machineId)) return w;
  return 1;
}

/** "15 × 12", or for a weight of nothing on a plate-loaded machine, "Empty × 12". */
function weightText(machine: Machine, weight: number, reps: number) {
  const w = weight === 0 && machine.load === 'plate' ? 'Empty' : `${+weight.toFixed(2)}`;
  return `${w} × ${reps}`;
}

function GymRow({ item, forecast, shown, fromWeek, onPress }: { item: SessionItem; forecast?: Forecast; shown: { week: number; label: string }[]; fromWeek: number; onPress: () => void }) {
  const machine = MACHINE_BY_ID[item.machineId];
  const cells = shown.map((m) => {
    const t = forecast && m.week >= fromWeek ? targetFor(forecast, m.week) : null;
    return { label: m.label, value: t ? weightText(machine, t.weight, t.reps) : '—' };
  });
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${machine.name}. Open the exercise`} style={({ pressed }) => [{ gap: 6 }, pressed && { opacity: 0.7 }]}>
      <RowHead title={machine.name} does={item.does} />
      <Cells items={cells} />
      {fromWeek > 1 ? <Small>Joins the session in week {fromWeek}.</Small> : null}
      {machine.load === 'assisted' ? <Small>The figure is the help the machine gives, so it comes down as you get stronger.</Small> : null}
      {machine.load === 'plate' && cells.some((c) => c.value.startsWith('Empty')) ? <Small>Empty: the machine on its own, with no plates added.</Small> : null}
    </Pressable>
  );
}

function HomeRow({ weeks, shown, current, onOpen }: { weeks: (SessionItem | null)[]; shown: { week: number; label: string }[]; current: number; onOpen: (item: SessionItem) => void }) {
  const now = weeks[current - 1] ?? weeks.find(Boolean)!;
  const cells = shown.map((m) => {
    const it = weeks[m.week - 1];
    return { label: m.label, value: !it ? '—' : it.weight != null ? `${+it.weight.toFixed(2)} kg × ${it.reps}` : `${it.sets} × ${it.reps}` };
  });
  // Where the version changes from here on: "From week 5: Single Leg Glute Bridge".
  const changes: { week: number; item: SessionItem }[] = [];
  const key = (it: SessionItem) => `${it.machineId}|${it.variationId}`;
  let last = key(now);
  for (let w = current; w <= WEEKS; w++) {
    const it = weeks[w - 1];
    if (it && key(it) !== last) {
      changes.push({ week: w, item: it });
      last = key(it);
    }
  }
  // With a weight: which weight, and when it goes up.
  const weights = [...new Set(weeks.slice(current - 1).filter((it): it is SessionItem => !!it && it.weight != null).map((it) => it.weight!))];
  const startsLater = !weeks[current - 1];
  const name = (it: SessionItem) => exerciseTitle(it.machineId, it.variationId).title;
  return (
    <View style={{ gap: 6 }}>
      <Pressable onPress={() => onOpen(now)} accessibilityRole="button" accessibilityLabel={`${name(now)}. Open the exercise`} style={({ pressed }) => [{ gap: 6 }, pressed && { opacity: 0.7 }]}>
        <RowHead title={name(now)} does={`${now.does}${now.each ? ' · each side' : ''}`} />
        <Cells items={cells} />
      </Pressable>
      {startsLater ? <Small>Joins the session in week {weeks.findIndex(Boolean) + 1}.</Small> : null}
      {weights.length ? (
        <Small>
          {homeWeightText(now.machineId, weights[0])}
          {weights.length > 1 ? `, then ${weights.slice(1).map((w) => homeWeightText(now.machineId, w)).join(', then ')} from week ${weeks.findIndex((it, i) => i >= current - 1 && it?.weight === weights[1]) + 1}` : ''}. {setsLine(weeks)}
        </Small>
      ) : null}
      {HOME_NOTES[now.variationId ?? ''] ? <Small>{HOME_NOTES[now.variationId ?? '']}</Small> : null}
      {changes
        .filter((c) => !startsLater || c.item !== now)
        .map((c) => (
          <Pressable key={c.week} onPress={() => onOpen(c.item)} accessibilityRole="button" accessibilityLabel={`From week ${c.week}: ${name(c.item)}. Open the exercise`}>
            <Small>
              From week {c.week}: <Small style={{ color: colors.accent }}>{name(c.item)}</Small>
              {c.item.each ? ', each side' : ''}. {HOME_NOTES[c.item.variationId ?? ''] ?? ''}
            </Small>
          </Pressable>
        ))}
    </View>
  );
}

/** "Two sets until week 2, then three." from a movement's weeks. */
function setsLine(weeks: (SessionItem | null)[]) {
  const first = weeks.find(Boolean);
  const three = weeks.findIndex((it) => it?.sets === 3) + 1;
  if (!first || !three) return '';
  return first.sets === 3 ? 'Three sets.' : `Two sets until week ${three - 1}, then three.`;
}

function RowHead({ title, does }: { title: string; does: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Body style={{ flex: 1, color: colors.text }}>{title}</Body>
      <Label style={{ maxWidth: '45%', textAlign: 'right' }}>{does}</Label>
      <Ionicons name="chevron-forward" size={16} color={colors.faint} style={{ marginTop: 3 }} />
    </Row>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
});
