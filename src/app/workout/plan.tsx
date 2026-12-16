import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { MachinePicker } from '@/components/MachinePicker';
import { SwapSheet } from '@/components/SwapSheet';
import { Body, Button, Card, Chip, ChipRow, H2, H3, Label, LinkText, Pill, Platform, Row, Screen, Small } from '@/components/ui';
import { WayThumb } from '@/components/WayRow';
import { exerciseTitle, musclesOf } from '@/data/catalog';
import { GEAR, wayOf, type GearId, type Way } from '@/data/groups';
import { MACHINES } from '@/data/machines';
import { MUSCLES } from '@/data/muscles';
import { getActiveGym, getMachineLastTrained, getRecentSets, startSession, type GymProfileRow, type SetRow } from '@/lib/db';
import type { CareArea } from '@/data/gentle';
import { loadProfile } from '@/lib/profile';
import { kg } from '@/lib/format';
import { trendLabel } from '@/lib/overload';
import { computeRecovery } from '@/lib/recovery';
import { buildWorkout, historyByItem, itemKey, swapItem, type Focus, type PlanItem, type WorkoutPlan } from '@/lib/workout-builder';
import { colors, space } from '@/theme';

const FOCI: { id: Focus; label: string }[] = [
  { id: 'auto', label: 'Freshest' },
  { id: 'push', label: 'Push' },
  { id: 'pull', label: 'Pull' },
  { id: 'legs', label: 'Legs' },
  { id: 'core', label: 'Abs' },
  { id: 'full', label: 'Full body' },
];

/** Equipment a plan can be built for without a gym. Any mix of them can be on at once. */
const KIT: GearId[] = ['bodyweight', 'dumbbell', 'barbell', 'kettlebell', 'band', 'bar'];

/** How a kind of equipment reads in "Built for ...". */
const using = (g: GearId) => (g === 'bodyweight' ? 'body weight' : GEAR[g].using);

const listed = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);

export default function PlanScreen() {
  const db = useSQLiteContext();
  const [gym, setGym] = useState<GymProfileRow | null>(null);
  const [recentSets, setRecentSets] = useState<SetRow[]>([]);
  const [lastTrained, setLastTrained] = useState<Record<string, number>>({});
  const [focus, setFocus] = useState<Focus>('auto');
  const [count, setCount] = useState(6);
  // Empty means "my gym": build from its machines. Otherwise build from these kinds of equipment.
  const [kit, setKit] = useState<GearId[]>([]);
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [skipGroups, setSkipGroups] = useState<string[]>([]);
  // Exercises the user swapped, by the plan item they replace.
  const [swaps, setSwaps] = useState<Record<string, Way>>({});
  const [swapping, setSwapping] = useState<PlanItem | null>(null);
  const [picker, setPicker] = useState(false);
  const [extra, setExtra] = useState<string[]>([]);
  // The home default is applied once, so it does not undo a choice made on this screen.
  const homeApplied = useRef(false);
  const [care, setCare] = useState<CareArea[]>([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [g, sets, lt, profile] = await Promise.all([getActiveGym(db), getRecentSets(db, Date.now() - 1000 * 60 * 60 * 24 * 60), getMachineLastTrained(db), loadProfile(db)]);
        // Someone who trains at home starts from "no equipment"; they add what they own with the chips.
        setCare(profile?.care ?? []);
        if (profile?.place === 'home' && !homeApplied.current) {
          homeApplied.current = true;
          setKit(['bodyweight']);
        }
        setGym(g);
        setRecentSets(sets);
        setLastTrained(lt);
      })();
    }, [db])
  );

  const fromGym = kit.length === 0;

  const available = useMemo(() => {
    const base = gym ? (JSON.parse(gym.machine_ids) as string[]) : MACHINES.map((m) => m.id);
    return [...new Set([...base, ...extra])].filter((id) => !removed.includes(id));
  }, [gym, extra, removed]);

  const recovery = useMemo(() => computeRecovery(recentSets), [recentSets]);
  // Each exercise's own sets drive its target; a machine's target follows its main exercise.
  const history = useMemo(() => historyByItem(recentSets), [recentSets]);

  useEffect(() => {
    setPlan(buildWorkout({ available, kit: kit.length ? kit : undefined, skipGroups, recovery, history, lastTrained, focus, count, care }));
  }, [available, kit, skipGroups, recovery, history, lastTrained, focus, count, care]);

  // The plan as shown and as started: what was built, with the user's swaps in place.
  const rows = useMemo(
    () =>
      (plan?.items ?? []).map((built) => {
        const way = swaps[itemKey(built)];
        return { built, item: way ? swapItem(built, way, history[way.key] ?? []) : built };
      }),
    [plan, swaps, history]
  );

  const start = async () => {
    if (!plan) return;
    await startSession(db, plan.title, { ...plan, items: rows.map((r) => r.item) });
    router.replace('/(tabs)/workout');
  };

  // A different focus or different equipment is a different plan, so earlier swaps no longer apply.
  const chooseFocus = (f: Focus) => {
    setFocus(f);
    setSwaps({});
  };
  const chooseKit = (next: GearId[]) => {
    setKit(next);
    setSwaps({});
    setSkipGroups([]);
  };
  const toggleKit = (g: GearId) => chooseKit(kit.includes(g) ? kit.filter((x) => x !== g) : [...kit, g]);

  const remove = (built: PlanItem) => {
    if (fromGym) setRemoved((r) => [...r, built.machineId]);
    else {
      const group = wayOf(built.machineId, built.variationId)?.groupId;
      if (group) setSkipGroups((s) => [...s, group]);
    }
  };

  const empty = rows.length === 0;
  const short = !empty && rows.length < count;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={{ gap: space.sm }}>
          <H3>Equipment</H3>
          <ChipRow>
            <Chip label="My gym" active={fromGym} onPress={() => chooseKit([])} />
            {KIT.map((g) => (
              <Chip key={g} label={GEAR[g].name} active={kit.includes(g)} onPress={() => toggleKit(g)} />
            ))}
          </ChipRow>
          <Small>{fromGym ? 'Away from the gym? Pick what you have instead, one or several.' : 'Pick everything you have. The plan uses only that.'}</Small>
        </View>
        <View style={{ gap: space.sm }}>
          <H3>Focus</H3>
          <ChipRow>
            {FOCI.map((f) => (
              <Chip key={f.id} label={f.label} active={focus === f.id} onPress={() => chooseFocus(f.id)} />
            ))}
          </ChipRow>
        </View>
        <View style={{ gap: space.sm }}>
          <H3>How many exercises</H3>
          <Row>
            {[4, 5, 6, 7, 8].map((n) => (
              <Chip key={n} label={String(n)} active={count === n} onPress={() => setCount(n)} />
            ))}
          </Row>
        </View>

        <Platform>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <H2 style={{ flex: 1 }}>{plan?.title ?? 'Your plan'}</H2>
            <Label>{plan ? `${rows.length} exercise${rows.length === 1 ? '' : 's'}` : ''}</Label>
          </Row>
          {!fromGym ? (
            <Body>{kit.length === 1 && kit[0] === 'bodyweight' ? 'Uses no equipment at all, only the floor.' : `Built for ${listed(kit.map(using))}. No machines needed.`}</Body>
          ) : gym ? (
            <Body>
              Built from {gym.name}, {available.length} machines.
            </Body>
          ) : (
            <View style={{ gap: space.sm }}>
              <Body>No gym scanned yet, so every machine in the library counts as available.</Body>
              <LinkText title="Scan your gym" onPress={() => router.push('/scan/gym')} />
            </View>
          )}
          <Button title="Start this workout" arrow onPress={start} disabled={empty} />
        </Platform>

        <View style={{ gap: space.sm }}>
          <H3>In this order</H3>
          <Small>Muscles that have recovered and exercises you have not done lately come first. Swap one for other equipment, or remove it and the plan refills.</Small>
          {empty ? (
            <Card>
              <Body>
                {fromGym
                  ? 'Every muscle for this focus is still tired. Pick another focus, or take a rest day.'
                  : 'Nothing fits this equipment and focus right now. Add more equipment, or pick another focus.'}
              </Body>
            </Card>
          ) : null}
          {rows.map(({ built, item }, idx) => {
            const way = wayOf(item.machineId, item.variationId);
            const label = exerciseTitle(item.machineId, item.variationId);
            const muscles = musclesOf(item.machineId, item.variationId).primary;
            const tone = item.suggestion.trend === 'up' ? 'good' : item.suggestion.trend === 'deload' || item.suggestion.trend === 'stall' ? 'warn' : 'muted';
            return (
              <Card key={itemKey(built)} style={{ gap: space.xs, padding: space.md, paddingBottom: 0 }}>
                <Pressable
                  onPress={() => router.push({ pathname: '/machine/[id]', params: item.variationId ? { id: item.machineId, v: item.variationId } : { id: item.machineId } })}
                  accessibilityRole="button"
                  accessibilityHint="Opens the technique page"
                  style={({ pressed }) => [styles.top, pressed && { opacity: 0.8 }]}>
                  {way ? <WayThumb way={way} width={96} height={68} /> : null}
                  <View style={{ flex: 1, gap: 3 }}>
                    <H3>
                      {idx + 1}. {label.title}
                    </H3>
                    <Row style={{ flexWrap: 'wrap' }} gap={space.sm}>
                      <Small style={{ color: colors.text }}>
                        {item.sets} sets of {item.reps} reps{item.weight != null ? ` at ${kg(item.weight)}` : ''}
                      </Small>
                      <Pill text={trendLabel(item.suggestion.trend)} tone={tone} />
                    </Row>
                    <Small>
                      {label.on ? `${label.on} · ` : ''}
                      {/* The reason already names the muscles when it says they have recovered. */}
                      {item.why.includes('fully recovered') ? '' : `${muscles.map((p) => MUSCLES[p].name).join(', ')} · `}
                      {item.why}
                    </Small>
                  </View>
                </Pressable>
                {/* Swap and Remove sit at opposite ends, so a slip of the thumb cannot turn one into the other. */}
                <Row style={{ justifyContent: 'space-between' }}>
                  <LinkText title="Swap" onPress={() => setSwapping(built)} />
                  <LinkText title="Remove" tone="danger" onPress={() => remove(built)} />
                </Row>
              </Card>
            );
          })}
          {short ? (
            <Small>
              {rows.length === 1 ? 'Only 1 exercise fits' : `Only ${rows.length} exercises fit`} {fromGym ? 'these machines' : 'this equipment'} and focus.
            </Small>
          ) : null}
          {fromGym ? <Button title="Add a machine not listed" variant="secondary" onPress={() => setPicker(true)} /> : null}
        </View>
      </ScrollView>
      <SwapSheet
        // The sheet offers other ways to do what is in the slot now, which may itself be a swap.
        item={swapping ? (rows.find((r) => r.built === swapping)?.item ?? swapping) : null}
        onClose={() => setSwapping(null)}
        onPick={(way) => {
          if (swapping) setSwaps((s) => ({ ...s, [itemKey(swapping)]: way }));
          setSwapping(null);
        }}
      />
      <MachinePicker
        visible={picker}
        onClose={() => setPicker(false)}
        exclude={available}
        onPick={(id) => {
          setPicker(false);
          setExtra((e) => [...e, id]);
          setRemoved((r) => r.filter((x) => x !== id));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
});
