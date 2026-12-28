import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSQLiteContext } from 'expo-sqlite';
import { ActiveWorkoutPanel, StartWorkoutPanel } from '@/components/ActiveWorkoutPanel';
import { MachineThumb } from '@/components/MachineThumb';
import { Body, Chip, H3, Label, Row, Screen, ScreenTitle, SearchField, Segments, Small } from '@/components/ui';
import { WayThumb } from '@/components/WayRow';
import { exerciseName, variationsFor } from '@/data/catalog';
import { allGroups, AREAS, GEAR, GEAR_ORDER, type GearId, type Group, type Way } from '@/data/groups';
import { CATEGORY_LABEL, MACHINES, type Category, type Machine } from '@/data/machines';
import { MUSCLES } from '@/data/muscles';
import { useActiveWorkout } from '@/lib/active-workout';
import { getActiveGym, getMachineLastTrained, startSession } from '@/lib/db';
import { relativeDays } from '@/lib/format';
import { useProfile } from '@/lib/profile';
import { colors, radius, space } from '@/theme';

/** The library read two ways: by the machine you are standing at, or by the exercise you want to do. */
type Mode = 'machines' | 'exercises';
const MODES: { id: Mode; label: string }[] = [
  { id: 'machines', label: 'Machines' },
  { id: 'exercises', label: 'Exercises' },
];

const CATS: (Category | 'all' | 'mygym')[] = ['all', 'mygym', 'push', 'pull', 'legs', 'core', 'cardio', 'free', 'functional'];
const GEARS: (GearId | 'all')[] = ['all', ...GEAR_ORDER];

/** Every exercise on each machine, so a search for "deadlift" finds the barbell and opens on the deadlift. */
type Hit = { id: string; name: string };
const EXERCISES: Record<string, (Hit & { key: string })[]> = Object.fromEntries(
  MACHINES.map((m) => [m.id, variationsFor(m.id).map((v) => ({ id: v.id, name: exerciseName(v), key: exerciseName(v).toLowerCase() }))])
);
const EXERCISE_COUNT = Object.values(EXERCISES).reduce((a, list) => a + list.length, 0);

type GroupHit = { group: Group; ways: Way[]; hits: Way[] };

/** The first-run setup is offered once each time the app is opened, until it has been answered or skipped. */
let setupOffered = false;

export default function LibraryScreen() {
  const db = useSQLiteContext();
  const workout = useActiveWorkout();
  const [mode, setMode] = useState<Mode>('machines');
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<(typeof CATS)[number]>('all');
  const [gear, setGear] = useState<(typeof GEARS)[number]>('all');
  const [lastTrained, setLastTrained] = useState<Record<string, number>>({});
  const [gymIds, setGymIds] = useState<string[] | null>(null);
  const profile = useProfile();

  useEffect(() => {
    if (profile !== null || setupOffered) return;
    // A moment after the Library has drawn: opening a second screen during the app's first frame makes a slow phone stall.
    const timer = setTimeout(() => {
      setupOffered = true;
      router.push('/setup');
    }, 600);
    return () => clearTimeout(timer);
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const [lt, gym] = await Promise.all([getMachineLastTrained(db), getActiveGym(db)]);
        if (!alive) return;
        setLastTrained(lt);
        setGymIds(gym ? (JSON.parse(gym.machine_ids) as string[]) : null);
      })();
      return () => {
        alive = false;
      };
    }, [db])
  );

  const machines = useMemo(() => {
    if (mode !== 'machines') return [];
    const q = query.trim().toLowerCase();
    const out: { machine: Machine; hits: Hit[] }[] = [];
    for (const m of MACHINES) {
      if (cat === 'mygym') {
        if (!gymIds || !gymIds.includes(m.id)) continue;
      } else if (cat !== 'all' && m.category !== cat) continue;
      if (!q) {
        out.push({ machine: m, hits: [] });
        continue;
      }
      const hits = EXERCISES[m.id].filter((e) => e.key.includes(q));
      const byMachine = m.name.toLowerCase().includes(q) || m.aliases.some((a) => a.toLowerCase().includes(q)) || m.primary.some((p) => MUSCLES[p].name.toLowerCase().includes(q));
      if (byMachine || hits.length) out.push({ machine: m, hits });
    }
    return out;
  }, [mode, query, cat, gymIds]);

  // Movements by body area, narrowed to the equipment chosen. A movement stays when it, its muscles or one of its exercises matches the search.
  const movements = useMemo(() => {
    if (mode !== 'exercises') return [];
    const q = query.trim().toLowerCase();
    return AREAS.map((area) => {
      const data: GroupHit[] = [];
      for (const group of allGroups()) {
        if (group.area !== area.id) continue;
        const ways = group.ways.filter((w) => (gear === 'all' || w.gear === gear));
        if (!ways.length) continue;
        if (!q) {
          data.push({ group, ways, hits: [] });
          continue;
        }
        const hits = ways.filter((w) => w.search.includes(q));
        const byGroup = group.name.toLowerCase().includes(q) || group.muscles.some((m) => MUSCLES[m].name.toLowerCase().includes(q));
        if (byGroup || hits.length) data.push({ group, ways, hits });
      }
      return { title: area.name, data };
    }).filter((section) => section.data.length);
  }, [mode, query, gear]);

  // A search looks through the whole library, not just the category that happened to be selected.
  const onSearch = (text: string) => {
    setQuery(text);
    if (text.trim() && cat !== 'all' && cat !== 'mygym') setCat('all');
  };

  const startEmpty = async () => {
    await startSession(db);
    router.navigate('/(tabs)/workout');
  };

  // The platform leads the list unless you are searching: the workout in progress, or the two ways to start one.
  // While the first read is still out (undefined) it shows nothing, so the idle panel never flashes before a running workout.
  const panel = workout ? <ActiveWorkoutPanel workout={workout} /> : workout === null ? <StartWorkoutPanel onStartEmpty={startEmpty} /> : null;
  // The way in to gentle exercises: always in Exercises, and in Machines for someone new or with something that needs care.
  const gentleLink = mode === 'exercises' || profile?.experience === 'new' || !!profile?.care.length;
  const header = query.trim() ? undefined : (
    <View style={{ gap: space.sm, marginBottom: mode === 'machines' ? 0 : space.xs }}>
      {panel}
      {gentleLink ? <GentleLink /> : null}
    </View>
  );

  return (
    <Screen>
      <ScreenTitle
        title="Library"
        right={
          <Label style={{ paddingBottom: 6 }}>
            <Text style={{ color: colors.text }}>{mode === 'machines' ? MACHINES.length : EXERCISE_COUNT}</Text> {mode === 'machines' ? 'stations' : 'exercises'}
          </Label>
        }
      />
      <View style={styles.modes}>
        <Segments options={MODES} value={mode} onChange={setMode} />
      </View>
      <View style={styles.search}>
        <SearchField placeholder={mode === 'machines' ? 'Search machines, exercises or muscles' : 'Search exercises or muscles'} value={query} onChangeText={onSearch} />
      </View>
      <View>
        <Label style={styles.rowLabel}>{mode === 'machines' ? 'Type of station' : 'Equipment'}</Label>
        {mode === 'machines' ? (
          <FlatList
            key="cats"
            horizontal
            showsHorizontalScrollIndicator={false}
            data={CATS}
            keyExtractor={(c) => c}
            contentContainerStyle={styles.chips}
            renderItem={({ item }) => (
              <Chip
                label={item === 'all' ? 'All' : item === 'mygym' ? `My gym${gymIds ? ` (${gymIds.length})` : ''}` : CATEGORY_LABEL[item]}
                active={cat === item}
                onPress={() => setCat(item)}
              />
            )}
          />
        ) : (
          <FlatList
            key="gears"
            horizontal
            showsHorizontalScrollIndicator={false}
            data={GEARS}
            keyExtractor={(g) => g}
            contentContainerStyle={styles.chips}
            renderItem={({ item }) => <Chip label={item === 'all' ? 'Any' : GEAR[item].name} active={gear === item} onPress={() => setGear(item)} />}
          />
        )}
        <Small style={styles.effect}>{mode === 'machines' ? catLine(cat, machines.length, gymIds) : gearLine(gear, movements.reduce((a, s) => a + s.data.reduce((b, r) => b + r.ways.length, 0), 0))}</Small>
      </View>
      {mode === 'machines' ? (
        <FlatList
          key="machines"
          data={machines}
          keyExtractor={(row) => row.machine.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListHeaderComponent={header}
          ListHeaderComponentStyle={{ marginBottom: space.xs }}
          renderItem={({ item }) => <MachineRow machine={item.machine} hits={item.hits} last={lastTrained[item.machine.id]} />}
          ListEmptyComponent={
            <Nothing text={cat === 'mygym' && !gymIds ? 'Scan your gym from the Scan tab to build your own machine list.' : 'No machine, exercise or muscle matches that. Try a shorter word.'} />
          }
        />
      ) : (
        <SectionList
          key="exercises"
          sections={movements}
          keyExtractor={(row) => row.group.id}
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={7}
          contentContainerStyle={styles.sections}
          ListHeaderComponent={header}
          renderSectionHeader={({ section }) => (
            <Row style={styles.sectionHead}>
              <H3>{section.title}</H3>
              <Label>{section.data.reduce((a, row) => a + row.ways.length, 0)}</Label>
            </Row>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => <MovementRow row={item} gear={gear} query={query.trim()} />}
          ListEmptyComponent={
            <Nothing text={query.trim() ? 'No exercise or muscle matches that. Try a shorter word, or another kind of equipment.' : `Nothing in the library uses ${gear === 'all' ? 'that' : GEAR[gear].using}.`} />
          }
        />
      )}
    </Screen>
  );
}

/** What the station chips show, said under them. */
const CAT_LINE: Record<Category, string> = {
  push: 'Presses and flys for the chest, shoulders and the backs of the arms.',
  pull: 'Pulldowns, rows and curls for the back and the fronts of the arms.',
  legs: 'Presses, squats and curls for the legs and glutes.',
  core: 'Machines for the stomach and the lower back.',
  cardio: 'Treadmills, bikes, rowers, steppers and a rope.',
  free: 'Barbells, dumbbells, kettlebells, plates and the benches and racks they go with.',
  functional: 'Your body weight, bands, balls, bars, straps and the cable machine.',
};

function catLine(cat: (typeof CATS)[number], shown: number, gym: string[] | null) {
  if (cat === 'all') return `All ${MACHINES.length} stations. Pick a type to see fewer.`;
  if (cat === 'mygym') return gym ? `The ${gym.length} stations you scanned at your gym.` : 'Only the stations at your gym, once you have scanned it.';
  return `${shown} stations. ${CAT_LINE[cat]}`;
}

function gearLine(gear: (typeof GEARS)[number], shown: number) {
  return gear === 'all' ? `All ${shown} exercises, whatever they need. Pick equipment to see only what you can do with it.` : `${shown} exercises with ${GEAR[gear].using}.`;
}

/** The way in to gentle exercises: its own pages, sorted by what you have. */
function GentleLink() {
  return (
    <Pressable onPress={() => router.push('/gentle')} accessibilityRole="button" android_ripple={{ color: 'rgba(242,239,232,0.10)' }} style={({ pressed }) => [styles.gentle, pressed && { opacity: 0.82 }]}>
      <Ionicons name="leaf-outline" size={24} color={colors.text} />
      <View style={{ flex: 1, gap: 2 }}>
        <H3>Gentle exercises</H3>
        <Small>Easy beginner moves, sorted by what you have.</Small>
      </View>
      <Ionicons name="chevron-forward" size={22} color={colors.accent} />
    </Pressable>
  );
}

function Nothing({ text }: { text: string }) {
  return (
    <View style={{ padding: space.xl, alignItems: 'center', gap: 6 }}>
      <H3>Nothing here</H3>
      <Small style={{ textAlign: 'center' }}>{text}</Small>
    </View>
  );
}

function MachineRow({ machine, hits, last }: { machine: Machine; hits: Hit[]; last?: number }) {
  const count = EXERCISES[machine.id].length;
  // When the search matched exercises on this machine, open the page on the first of them.
  const open = () => router.push({ pathname: '/machine/[id]', params: hits.length ? { id: machine.id, v: hits[0].id } : { id: machine.id } });
  return (
    <Pressable onPress={open} accessibilityRole="button" android_ripple={{ color: 'rgba(242,239,232,0.10)' }} style={({ pressed }) => [styles.row, pressed && { opacity: 0.82 }]}>
      <MachineThumb machine={machine} width={108} height={76} />
      <View style={{ flex: 1, gap: 3 }}>
        <H3 numberOfLines={2}>{machine.name}</H3>
        {hits.length ? <Matches names={hits.map((h) => h.name)} /> : <Small numberOfLines={1}>{machine.primary.map((p) => MUSCLES[p].name).join(', ')}</Small>}
        <View style={styles.meta}>
          <Small style={{ color: colors.faint }}>{count > 1 ? `${count} exercises` : '1 exercise'}</Small>
          {last ? (
            <>
              <View style={styles.mark} />
              <Small style={{ color: colors.text }}>Trained {relativeDays(last)}</Small>
            </>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/** One movement: what it is, and what you can do it with. */
function MovementRow({ row, gear, query }: { row: GroupHit; gear: GearId | 'all'; query: string }) {
  const { group, ways, hits } = row;
  // Opens on the equipment and the search already chosen, so the page shows what the row promised.
  const open = () => router.push({ pathname: '/group/[id]', params: { id: group.id, ...(gear !== 'all' ? { gear } : {}), ...(hits.length && query ? { q: query } : {}) } });
  return (
    <Pressable onPress={open} accessibilityRole="button" android_ripple={{ color: 'rgba(242,239,232,0.10)' }} style={({ pressed }) => [styles.row, pressed && { opacity: 0.82 }]}>
      <WayThumb way={hits[0] ?? ways[0]} width={108} height={76} />
      <View style={{ flex: 1, gap: 3 }}>
        <H3 numberOfLines={2}>{group.name}</H3>
        {hits.length ? (
          <Matches names={hits.map((h) => h.name)} />
        ) : (
          <Small numberOfLines={2}>{gear === 'all' ? group.gears.map((g) => GEAR[g].name).join(', ') : group.muscles.map((m) => MUSCLES[m].name).join(', ')}</Small>
        )}
        <Small style={{ color: colors.faint, marginTop: 2 }}>
          {ways.length === 1 ? '1 exercise' : `${ways.length} exercises`}
          {gear !== 'all' ? ` with ${GEAR[gear].using}` : ''}
        </Small>
      </View>
    </Pressable>
  );
}

/** The exercises a search matched inside a row. */
function Matches({ names }: { names: string[] }) {
  return (
    <Body numberOfLines={2} style={{ fontSize: 13, lineHeight: 18 }}>
      {names.slice(0, 2).join(', ')}
      {names.length > 2 ? ` and ${names.length - 2} more` : ''}
    </Body>
  );
}

const styles = StyleSheet.create({
  modes: { paddingHorizontal: space.lg, paddingTop: space.xs, paddingBottom: space.sm },
  search: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  chips: { paddingHorizontal: space.lg, gap: space.sm },
  rowLabel: { paddingHorizontal: space.lg },
  effect: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  gentle: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md, minHeight: 64, overflow: 'hidden' },
  list: { paddingHorizontal: space.lg, gap: 10, paddingBottom: 40 },
  sections: { paddingHorizontal: space.lg, paddingBottom: 40 },
  sectionHead: { justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.lg, marginBottom: space.sm, paddingBottom: 6, borderBottomWidth: 1, borderColor: colors.border },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    overflow: 'hidden',
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  /** A dab of green paint: this machine has been trained. Green says done; yellow is kept for what can be pressed. */
  mark: { width: 8, height: 8, backgroundColor: colors.good, marginLeft: 4 },
});
