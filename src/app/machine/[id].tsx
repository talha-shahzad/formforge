import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useFocusEffect, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useSQLiteContext } from 'expo-sqlite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { ExercisePhotos } from '@/components/ExercisePhotos';
import { ExercisePicker } from '@/components/ExercisePicker';
import { FormPlayer } from '@/components/FormPlayer';
import { DOCK_HEIGHT, LogBar, LogSheet } from '@/components/LogDock';
import { MachineIllustration } from '@/components/MachineIllustration';
import { MuscleMap } from '@/components/MuscleMap';
import { RestTimer } from '@/components/RestTimer';
import { SetLogger } from '@/components/SetLogger';
import { guideAt, StartGuide, type GuideState } from '@/components/StartGuide';
import { WayRow } from '@/components/WayRow';
import { Body, Button, Card, Chip, Divider, H1, H2, H3, Label, LinkText, Num, Pill, Row, Screen, Segments, Small } from '@/components/ui';
import { activationOf, exerciseName, isApproximate, machineOwnPhoto, setupFor, SOURCE_CREDIT, sourceFor, stationAdviceApplies, stepsFor, variationsFor } from '@/data/catalog';
import { CARE_AREAS, CARE_NOTE, caresFor, leftOut } from '@/data/gentle';
import { alternativesFor, wayOf, type Way } from '@/data/groups';
import { easierHarder, effortTips } from '@/data/ladders';
import { CATEGORY_LABEL, LOAD_LABEL, MACHINE_BY_ID } from '@/data/machines';
import { PAIN_LINE, troublesFor, type Trouble } from '@/data/troubles';
import { useClip } from '@/lib/clip/ClipProvider';
import { addReferenceEmbedding, countReferenceImages, deleteReferenceImages, deleteSet, getOpenSession, getSetsForMachine, logSet, startSession, type SetRow } from '@/lib/db';
import { formatDate, kg, relativeDays, setText } from '@/lib/format';
import { bestE1rm, groupBySession, roundToStep, suggestNext, trendLabel } from '@/lib/overload';
import { pickPhoto } from '@/lib/photos';
import { DEFAULT_PROFILE, useProfile } from '@/lib/profile';
import { homeTarget, homeWeightText, programmeInfo, useRun, WEEKS } from '@/lib/programme';
import { progressOf } from '@/lib/progress';
import { restLength, startRest } from '@/lib/rest-timer';
import { hasStartingWeight } from '@/lib/starting-weight';
import { prepareForClip } from '@/lib/vision';
import { colors, fonts, radius, space } from '@/theme';

/** With many exercises, the first few show as chips and the rest open in the picker. */
const CHIP_LIMIT = 6;
/** How many other kinds of equipment to list before "See all". */
const WAY_LIMIT = 5;

export default function MachineScreen() {
  // `v` opens the page on a particular variation, e.g. /machine/lat_pulldown?v=v_bar
  const { id, v } = useLocalSearchParams<{ id: string; v?: string }>();
  const machine = MACHINE_BY_ID[id ?? ''];
  const db = useSQLiteContext();
  const clip = useClip();
  const [history, setHistory] = useState<SetRow[]>([]);
  const [openSessionId, setOpenSessionId] = useState<number | null>(null);
  const [refCount, setRefCount] = useState(0);
  const [teaching, setTeaching] = useState(false);
  // What the viewer under the exercise choice shows; null until chosen, which picks the best one there is.
  const [view, setView] = useState<'3d' | 'photos' | null>(null);
  // The logger, risen from the bar at the foot of the page.
  const [logging, setLogging] = useState(false);
  const insets = useSafeAreaInsets();
  const [picking, setPicking] = useState(false);
  const [variationId, setVariationId] = useState<string | null>(v ?? null);
  const profile = useProfile();
  const run = useRun();
  // Where the starting-weight guide is, per exercise on this page.
  const [guides, setGuides] = useState<Record<string, GuideState>>({});
  // A link can arrive while this page is already open; follow it.
  const [linked, setLinked] = useState(v);
  if (v !== linked) {
    setLinked(v);
    setVariationId(v ?? null);
  }

  const variations = machine ? variationsFor(machine.id) : [];
  const variation = variations.find((x) => x.id === variationId) ?? variations[0];
  // The chips always include the selected exercise, even when it was picked from further down the list.
  const chips = variations.length <= CHIP_LIMIT ? variations : variations.slice(0, CHIP_LIMIT - 1).includes(variation) ? variations.slice(0, CHIP_LIMIT - 1) : [variation, ...variations.slice(0, CHIP_LIMIT - 2)];
  const source = sourceFor(variation);
  const ownPhoto = machine ? machineOwnPhoto(machine.id) : null;
  const activation = useMemo(() => (machine ? activationOf(variation, machine) : {}), [variation, machine]);
  // The same movement with other equipment, for when this station is taken or you do not have it.
  const others = useMemo(() => (machine ? alternativesFor(machine.id, variation?.id) : null), [machine, variation]);

  // The next easier and next harder version of this movement, for someone it does not suit yet or no longer tests.
  const ladder = machine ? easierHarder(machine.id, variation?.id) : null;

  const refresh = useCallback(async () => {
    if (!machine) return;
    const [sets, open, refs] = await Promise.all([getSetsForMachine(db, machine.id), getOpenSession(db), countReferenceImages(db)]);
    setHistory(sets);
    setOpenSessionId(open?.id ?? null);
    setRefCount(refs[machine.id] ?? 0);
  }, [db, machine]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  // Progression and history follow the selected exercise. Sets logged without one belong to the machine's main exercise.
  const mainId = variations[0]?.id;
  const selectedId = variation?.id;
  const exerciseHistory = useMemo(() => history.filter((s) => (s.variation_id ?? mainId) === selectedId), [history, mainId, selectedId]);
  // The target comes from earlier workouts only, so it holds still while today's sets are logged.
  const suggestion = useMemo(() => (machine ? suggestNext(machine, exerciseHistory.filter((s) => s.session_id !== openSessionId)) : null), [machine, exerciseHistory, openSessionId]);
  const sessions = useMemo(() => groupBySession(exerciseHistory), [exerciseHistory]);
  const todaySets = useMemo(() => (openSessionId ? exerciseHistory.filter((s) => s.session_id === openSessionId) : []), [exerciseHistory, openSessionId]);

  if (!machine) {
    return (
      <Screen style={{ padding: space.lg }}>
        <H2>Machine not found</H2>
      </Screen>
    );
  }

  const cardio = machine.load === 'cardio';
  // Setup first (the station's adjustments, then what this exercise adds), then the movement.
  const setup = setupFor(machine, variation);
  const how = stepsFor(machine, variation);
  const advice = stationAdviceApplies(machine, variation);
  const motion = variation?.rig.motion ?? machine.motion;
  // Level and whether it is a compound or isolation movement. Push or pull is already said by the category tag.
  const facts = [source?.level, source?.mechanic].filter((t): t is string => !!t);
  // Nothing logged for this exercise yet: offer the guide that finds a first weight. It opens by itself for someone new to training.
  const guideKey = selectedId ?? machine.id;
  const guide = guides[guideKey] ?? guideAt(profile?.experience === 'new' ? 'open' : 'closed');
  // The guide is for before the first set; once it has found a weight, its answer stays for the rest of this first workout.
  // The home programme sets the reps (and, with dumbbells or a kettlebell, the weight) of its exercises week by week, in place of the autopilot.
  const scheduled = homeTarget(run ?? null, machine.id, variation?.id, undefined, profile?.care ?? []);
  // The programme already names a weight, so the guide that finds one is not needed.
  const firstVisit = suggestion?.trend === 'start' && hasStartingWeight(machine) && scheduled?.weight == null && (todaySets.length === 0 || guide.phase === 'done');
  const guiding = firstVisit && guide.phase === 'open';
  const found = firstVisit && guide.phase === 'done' ? guide.weight : null;

  const tips = effortTips(machine);
  // Simple mode folds every section below the set logger and drops the figures a beginner does not need yet.
  const simple = !!profile?.simple;
  const way = wayOf(machine.id, variation?.id);
  const care = profile?.care ?? [];
  // An exercise to move to is not offered when it loads a part this person said needs care.
  const troubles = cardio ? [] : troublesFor(way).map((t) => (t.to && leftOut(t.to.machineId, t.to.variation.id, care) ? { ...t, to: undefined } : t));
  // Parts of the body this person said need care, that this movement loads.
  const cares = caresFor(way, care);
  const progress = progressOf(machine, sessions);
  // One light set before the first real one, at about half the weight, when there is a weight to halve.
  const target = found ?? scheduled?.weight ?? suggestion?.weight ?? 0;
  const warmUp = !cardio && !guiding && !scheduled && machine.load !== 'assisted' && todaySets.length === 0 && target > 0 ? roundToStep(target / 2, machine.weightStep || 2.5) : 0;
  const openWay = (way: { machineId: string; variation: { id: string } }) => router.push({ pathname: '/machine/[id]', params: { id: way.machineId, v: way.variation.id } });

  // The viewer opens on the 3D figure when there is one that shows this exact exercise. In simple mode,
  // or when the figure only shows the nearest movement, it opens on the photos and the figure is one press away.
  const has3d = motion !== 'none';
  const approximate = has3d && isApproximate(variation, machine);
  const media = has3d && (view ?? (simple || approximate ? 'photos' : '3d')) === '3d' ? '3d' : 'photos';

  // What the bar at the foot of the page says: the next set, newest set's weight first, else the target.
  const lastToday = todaySets[0];
  const nextReps = scheduled?.reps ?? (suggestion?.reps || machine.repRange[1]);
  const nextWeight = lastToday?.weight ?? found ?? scheduled?.weight ?? suggestion?.weight ?? null;
  const planned = scheduled?.sets ?? suggestion?.sets ?? 0;
  const setLine = (w: number | null) => (!w ? `${nextReps} reps` : machine.load === 'assisted' ? `${nextReps} reps, ${kg(w)} help` : `${kg(w)} × ${nextReps}`);
  const bar = cardio
    ? { label: todaySets.length ? `${todaySets.length} logged today` : 'Cardio', value: lastToday ? setText(lastToday, true) : 'Log a session', action: 'Log' }
    : guiding
      ? { label: 'First time on this', value: 'Find your weight', action: 'Start' }
      : found != null && todaySets.length === 0
        ? { label: 'Start at', value: setLine(found), action: 'Log set' }
        : nextWeight == null && todaySets.length === 0 && machine.load !== 'body'
          ? // Nothing to go on yet: say so rather than show reps with no weight.
            { label: 'First time on this', value: 'Pick a weight', action: 'Log set' }
          : {
            label: planned && todaySets.length < planned ? `Set ${todaySets.length + 1} of ${planned}` : todaySets.length ? `${todaySets.length} sets done · one more?` : 'Next set',
            value: setLine(nextWeight),
            action: 'Log set',
          };

  const onLog = async (weight: number, reps: number, rpe: number | null) => {
    const session = await startSession(db);
    await logSet(db, session.id, machine.id, weight, reps, rpe, variation?.id ?? null);
    await refresh();
    if (!cardio) {
      // A lift that moves several joints needs a longer rest than one that moves a single joint.
      const kind = source?.mechanic === 'isolation' ? 'isolation' : 'compound';
      const seconds = await restLength(db, (profile ?? DEFAULT_PROFILE).goal, kind);
      startRest(seconds, variation ? exerciseName(variation) : machine.name, kind);
    }
  };

  const removeSet = (setId: number) =>
    Alert.alert('Delete this set?', 'It is removed from the workout and from your history.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete set', style: 'destructive', onPress: async () => { await deleteSet(db, setId); refresh(); } },
    ]);

  const teach = async (from: 'camera' | 'library') => {
    const uri = await pickPhoto(from);
    if (!uri) return;
    setTeaching(true);
    try {
      const prepared = await prepareForClip(uri);
      const [vec] = await clip.embedImages([prepared.dataUrl]);
      await addReferenceEmbedding(db, machine.id, vec);
      await refresh();
      Alert.alert('Saved', `The recogniser now has ${refCount + 1} reference photo${refCount + 1 === 1 ? '' : 's'} of this ${machine.name.toLowerCase()}.`);
    } catch (e: any) {
      Alert.alert('Could not save the photo', e?.message ?? 'Try again with a different photo.');
    } finally {
      setTeaching(false);
    }
  };

  /** Everything below the set logger, by name: the two modes show them in different orders, and simple mode folds them. */
  const sections: Record<string, React.ReactNode> = {
    effort: tips ? (
      <Fold title="Too hard or too easy?" simple={simple}>
        <Label>If it is too hard</Label>
        <Small>{tips.hard}</Small>
        {ladder?.easier ? (
          <>
            <Small style={{ color: colors.text }}>Or step down to this:</Small>
            <WayRow way={ladder.easier.way} onPress={() => openWay(ladder.easier!.way)} />
            <Small>{ladder.easier.why}</Small>
          </>
        ) : ladder?.ladder ? (
          <Small>This is the easiest version of the movement in the library.</Small>
        ) : null}
        <Label style={{ marginTop: space.sm }}>If it is too easy</Label>
        <Small>{tips.easy}</Small>
        {ladder?.harder ? (
          <>
            <Small style={{ color: colors.text }}>When that is no longer enough, the next step up:</Small>
            <WayRow way={ladder.harder.way} onPress={() => openWay(ladder.harder!.way)} />
            <Small>{ladder.harder.why}</Small>
          </>
        ) : ladder?.ladder ? (
          <Small>This is the hardest version of the movement in the library. Keep adding weight or reps.</Small>
        ) : null}
      </Fold>
    ) : null,

    troubles: troubles.length ? (
      <Fold title="Something feels wrong?" simple={simple}>
        <Small>Press what you notice to see what to change.</Small>
        {troubles.map((x) => (
          <TroubleRow key={x.feel} trouble={x} onOpen={openWay} />
        ))}
        <Small>{PAIN_LINE}</Small>
      </Fold>
    ) : null,

    others:
      others && others.ways.length > 0 ? (
        <Fold
          title={others.sameMovement ? 'Other ways to do it' : 'Without this equipment'}
          simple={simple}
          right={others.sameMovement && others.group ? <LinkText title={`See all ${others.group.ways.length}`} onPress={() => router.push({ pathname: '/group/[id]', params: { id: others.group!.id } })} /> : null}>
          <Small>
            {others.sameMovement && others.group
              ? `${others.group.name} with other equipment, for when this is taken or you do not have it.`
              : 'Nothing else does this exact movement. These work the same main muscle.'}
          </Small>
          {others.ways.slice(0, WAY_LIMIT).map((w) => (
            <WayRow key={w.key} way={w} onPress={() => openWay(w)} />
          ))}
        </Fold>
      ) : null,

    muscles: (
      <Fold title="Muscles worked" simple={simple}>
        <Card>
          <MuscleMap primary={variation?.primary ?? machine.primary} secondary={variation?.secondary ?? machine.secondary} />
        </Card>
      </Fold>
    ),

    setup: setup.length ? (
      <Fold title={cardio ? 'Before you start' : 'Set up'} simple={simple}>
        <Steps items={setup} kind="numbered" />
      </Fold>
    ) : null,

    how: how.steps.length ? (
      <Fold title="How to do it" simple={simple} open>
        <Steps items={how.steps} kind="numbered" />
        {how.fromDatabase ? <Small style={{ textAlign: 'right' }}>{SOURCE_CREDIT}</Small> : null}
      </Fold>
    ) : null,

    cues:
      advice && machine.cues.length ? (
        <Fold title="Cues" simple={simple}>
          <Steps items={machine.cues} kind="do" />
        </Fold>
      ) : null,

    mistakes:
      advice && machine.mistakes.length ? (
        <Fold title="Common mistakes" simple={simple}>
          <Steps items={machine.mistakes} kind="avoid" />
        </Fold>
      ) : null,

    history: (
      <Fold title={simple ? 'Your progress' : 'History'} simple={simple}>
        <Card style={{ gap: space.md }}>
          {sessions.length === 0 ? (
            <Small>{variations.length > 1 ? 'No sets logged for this exercise yet.' : 'No sets logged on this machine yet.'}</Small>
          ) : (
            <>
              {progress.change ? (
                <Row style={{ alignItems: 'flex-start' }} gap={space.md}>
                  <Ionicons
                    name={progress.direction === 'up' ? 'arrow-up' : progress.direction === 'down' ? 'arrow-down' : progress.direction === 'level' ? 'remove' : 'flag-outline'}
                    size={20}
                    color={progress.direction === 'up' ? colors.good : colors.muted}
                    style={{ marginTop: 1, width: 24, textAlign: 'center' }}
                  />
                  <Body style={{ flex: 1 }}>{progress.change}</Body>
                </Row>
              ) : null}
              {progress.nudge ? <Small style={{ color: colors.text }}>{progress.nudge}</Small> : null}
              {simple ? null : <E1rmChart sessions={sessions} />}
              {sessions.slice(0, simple ? 3 : 6).map((sess) => (
                <View key={sess[0].session_id} style={{ gap: 2 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Label style={{ color: colors.text }}>{formatDate(sess[0].created_at)}</Label>
                    <Label>{relativeDays(sess[0].created_at)}</Label>
                  </Row>
                  <Text style={styles.sets}>{sess.map((s) => setText(s, cardio)).join('   ')}</Text>
                  {!simple && !cardio && bestE1rm(sess) > 0 ? <Small>Estimated one-rep max {Math.round(bestE1rm(sess))} kg</Small> : null}
                </View>
              ))}
            </>
          )}
        </Card>
      </Fold>
    ),

    teach: (
      <Fold title="Teach the recogniser" simple={simple}>
        <Card style={{ gap: space.md }}>
          <Small>
            Photos of your gym's version of this machine make identification more accurate. Confirming a scan result saves one too. {refCount > 0 ? `${refCount} saved.` : 'None saved yet.'} Only a compact numeric fingerprint is stored, never the photo.
          </Small>
          <Row>
            <Button title="Camera" small variant="secondary" onPress={() => teach('camera')} loading={teaching} disabled={clip.status !== 'ready'} style={{ flex: 1 }} />
            <Button title="Photo library" small variant="secondary" onPress={() => teach('library')} loading={teaching} disabled={clip.status !== 'ready'} style={{ flex: 1 }} />
          </Row>
          {clip.status !== 'ready' ? <Small style={{ color: colors.warn }}>The recognition model is not ready yet. Open the Scan tab to see its progress.</Small> : null}
          {refCount > 0 ? (
            <LinkText
              title={`Forget the ${refCount} saved`}
              tone="danger"
              onPress={() =>
                Alert.alert('Forget these reference photos?', `The recogniser goes back to knowing the ${machine.name.toLowerCase()} only from its description. Use this if a photo of another machine was saved here by mistake.`, [
                  { text: 'Keep them', style: 'cancel' },
                  { text: 'Forget them', style: 'destructive', onPress: async () => { await deleteReferenceImages(db, machine.id); refresh(); } },
                ])
              }
            />
          ) : null}
        </Card>
      </Fold>
    ),
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: machine.name.toUpperCase() }} />
      <ScrollView contentContainerStyle={[styles.page, { paddingBottom: DOCK_HEIGHT + insets.bottom + space.xl }]} keyboardShouldPersistTaps="handled">
        {/* The choice of exercise comes first, with what it changes straight under it. */}
        {variations.length > 1 ? (
          <View style={{ gap: space.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H3>{machine.multi ? 'Exercises' : 'Variations'}</H3>
              {variations.length > chips.length ? <LinkText title={`See all ${variations.length}`} onPress={() => setPicking(true)} /> : null}
            </Row>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ marginHorizontal: -space.lg }}>
              {chips.map((x) => (
                <Chip key={x.id} label={x.name} active={x.id === variation?.id} onPress={() => setVariationId(x.id)} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* How the exercise is done: the 3D figure on the machine, or the real photos. */}
        <View style={{ gap: space.sm }}>
          {has3d ? (
            <Segments
              options={[
                { id: '3d', label: '3D figure' },
                { id: 'photos', label: 'Photos' },
              ]}
              value={media}
              onChange={setView}
            />
          ) : null}
          {media === '3d' ? (
            <>
              <FormPlayer motionId={motion} rig={variation?.rig} activation={activation} />
              {approximate ? <Small>The 3D figure shows the closest movement in the library. For this exercise, follow the photos and steps.</Small> : null}
            </>
          ) : source?.photos.length ? (
            <View style={{ gap: 6 }}>
              <ExercisePhotos key={variation?.id} photos={source.photos} />
              {variation?.photoNote ? <Small>{variation.photoNote}</Small> : null}
            </View>
          ) : ownPhoto ? (
            <View style={{ gap: 6 }}>
              <Image source={ownPhoto.photo} style={styles.ownPhoto} contentFit="cover" transition={200} accessibilityLabel={`Photo of a ${machine.name.toLowerCase()}`} />
              <Small style={{ textAlign: 'right' }}>{ownPhoto.credit}</Small>
            </View>
          ) : (
            <View style={styles.hero}>
              <MachineIllustration art={machine.art} width={240} height={150} />
            </View>
          )}
        </View>

        {/* Which muscles it works. */}
        {sections.muscles}

        {/* What this exercise is, then how to do it. */}
        <View style={{ gap: space.sm }}>
          <H1>{variation ? exerciseName(variation) : machine.name}</H1>
          <Row style={{ flexWrap: 'wrap' }} gap={6}>
            <Pill text={CATEGORY_LABEL[machine.category]} tone={cardio ? 'blue' : 'accent'} />
            {simple ? null : <Pill text={LOAD_LABEL[machine.load]} tone="muted" />}
            {machine.repRange[1] > 0 && <Pill text={`${machine.repRange[0]} to ${machine.repRange[1]} reps`} tone="muted" />}
            {simple
              ? null
              : facts.map((t) => (
                  <Pill key={t} text={t} tone="muted" />
                ))}
          </Row>
          {variation === variations[0] || !variation ? <Body>{machine.summary}</Body> : null}
          {variation?.focus ? <Body style={{ color: colors.muted }}>{variation.focus}</Body> : null}
          {variation?.equipment ? (
            <Small>
              <Text style={{ color: colors.text }}>Needs </Text>
              {variation.equipment}
            </Small>
          ) : null}
        </View>

        {cares.length ? (
          <View style={styles.care}>
            <Small style={{ color: colors.text }}>
              You said {cares.map((c) => CARE_AREAS.find((a) => a.id === c.area)!.said).join(' and ')} need{cares.length === 1 && cares[0].area === 'lower_back' ? 's' : ''} care, and this movement loads {cares.length === 1 ? (cares[0].area === 'lower_back' ? 'it' : 'them') : 'them'}. {CARE_NOTE[cares[0].area]}
              {cares.some((c) => c.level === 'avoid') ? ' The app leaves this exercise out of the workouts it drafts for you.' : ''}
            </Small>
            <Small>A rule of thumb by movement, not medical advice. Stop if it hurts.</Small>
          </View>
        ) : null}

        {(simple ? ['setup', 'how', 'effort', 'troubles', 'others', 'cues', 'mistakes', 'history'] : ['setup', 'how', 'cues', 'mistakes', 'effort', 'troubles', 'others', 'history', 'teach']).map((key) => (
          <React.Fragment key={key}>{sections[key]}</React.Fragment>
        ))}
      </ScrollView>

      {/* The logger: a bar at the foot of the page that always shows the next set, and opens into a sheet. */}
      <LogBar label={bar.label} value={bar.value} action={bar.action} onPress={() => setLogging(true)} />
      <LogSheet visible={logging} onClose={() => setLogging(false)} title={variation ? exerciseName(variation) : machine.name}>
        {(dismiss) => (
          <>
            {firstVisit ? <StartGuide machine={machine} reps={machine.repRange[1]} state={guide} onChange={(next) => setGuides((g) => ({ ...g, [guideKey]: next }))} /> : null}
            {guiding || found != null ? null : scheduled ? (
              <View style={{ gap: 6 }}>
                <H2>
                  {scheduled.sets} sets of {scheduled.reps}
                  {scheduled.each ? ' each side' : ''}
                  {scheduled.weight != null ? ` · ${homeWeightText(machine.id, scheduled.weight)}` : ''}
                </H2>
                <Small>
                  Week {scheduled.week} of {WEEKS} of {programmeInfo('women_home').name}. The programme sets the {scheduled.weight != null ? 'weight and reps' : 'reps'} of each week and raises them on its own; stop a set early if your form slips.
                  {scheduled.weight != null ? ' If the last reps feel easy, use the next weight up; if you cannot finish the set, go one down.' : ''}
                </Small>
              </View>
            ) : suggestion ? (
              <View style={{ gap: 6 }}>
                {/* The headline has the board's full width; its tag follows it instead of squeezing it into three lines. */}
                <H2>{suggestion.headline}</H2>
                {simple ? null : (
                  <Row>
                    <Pill text={trendLabel(suggestion.trend)} />
                  </Row>
                )}
                <Small>{suggestion.reason}</Small>
                {suggestion.weight != null && suggestion.reps > 0 ? (
                  <Small>
                    Target: {suggestion.sets} sets of {suggestion.reps} reps{suggestion.weight ? ` at ${kg(suggestion.weight)}` : ''}
                    {suggestion.e1rm && !simple ? `. Estimated one-rep max ${Math.round(suggestion.e1rm)} kg` : ''}
                  </Small>
                ) : null}
              </View>
            ) : (
              <H2>Log a set</H2>
            )}
            {guiding ? null : (
              <>
                {warmUp > 0 && warmUp < target ? <Small>Warm up first: one easy set of 10 at {kg(warmUp)}. Do not log it.</Small> : null}
                {/* The next set starts from the weight of the one just logged. The sheet closes once a set is logged, leaving the bar to count the rest. */}
                <SetLogger
                  machine={machine}
                  initialWeight={nextWeight ?? undefined}
                  initialReps={scheduled?.reps ?? suggestion?.reps}
                  onLog={async (w, r, rpe) => {
                    await onLog(w, r, rpe);
                    dismiss();
                  }}
                  simple={simple}
                />
                {simple && !cardio ? (
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Small style={{ flex: 1 }}>A rep is one full movement. A set is a group of reps done without stopping.</Small>
                    <LinkText
                      title="Gym words"
                      onPress={() => {
                        setLogging(false);
                        router.push('/words');
                      }}
                    />
                  </Row>
                ) : null}
                <Small>{openSessionId ? 'Goes into the workout in progress.' : 'Your first set starts a new workout.'}</Small>
              </>
            )}
            <RestTimer />
            {todaySets.length > 0 ? (
              <View>
                <Divider />
                <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                  <H3>This workout</H3>
                  <LinkText
                    title="Open workout"
                    onPress={() => {
                      setLogging(false);
                      router.navigate('/(tabs)/workout');
                    }}
                  />
                </Row>
                {/* Newest first, numbered in the order they were done. */}
                {todaySets.map((s, i) => (
                  <View key={s.id} style={styles.setRow}>
                    <Label style={{ width: 52 }}>Set {todaySets.length - i}</Label>
                    <Num style={{ flex: 1, fontSize: 22, lineHeight: 26 }} numberOfLines={1}>
                      {setText(s, cardio)}
                    </Num>
                    {s.rpe ? <Label style={{ width: 60 }}>RPE {s.rpe}</Label> : null}
                    <LinkText title="Delete" tone="danger" onPress={() => removeSet(s.id)} />
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </LogSheet>
      <ExercisePicker
        visible={picking}
        title={machine.name}
        variations={variations}
        selectedId={variation?.id}
        onClose={() => setPicking(false)}
        onPick={(pick) => {
          setVariationId(pick);
          setPicking(false);
        }}
      />
    </Screen>
  );
}

/**
 * One section of the page: a heading and what belongs under it. In simple mode it is a row that
 * opens and closes, so the page shows one thing at a time.
 */
function Fold({ title, simple, open: startOpen = false, right, children }: { title: string; simple: boolean; open?: boolean; right?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  if (!simple) {
    return (
      <View style={{ gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <H3>{title}</H3>
          {right}
        </Row>
        {children}
      </View>
    );
  }
  return (
    <View style={{ gap: space.sm }}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} android_ripple={{ color: 'rgba(242,239,232,0.10)' }} style={({ pressed }) => [styles.fold, pressed && { opacity: 0.82 }]}>
        <H3 style={{ flex: 1 }}>{title}</H3>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={22} color={colors.text} />
      </Pressable>
      {open ? children : null}
    </View>
  );
}

/** One thing that can feel wrong: press it for what to change, and an exercise to move to if that does not help. */
function TroubleRow({ trouble, onOpen }: { trouble: Trouble & { to?: Way }; onOpen: (way: Way) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.trouble}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [styles.troubleHead, pressed && { opacity: 0.7 }]}>
        <Body style={{ flex: 1 }}>{trouble.feel}</Body>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.faint} />
      </Pressable>
      {open ? (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Small style={{ color: colors.text }}>{trouble.fix}</Small>
          {trouble.to ? (
            <>
              <Small>If that does not help, change to:</Small>
              <WayRow way={trouble.to} onPress={() => onOpen(trouble.to!)} />
              {trouble.why ? <Small>{trouble.why}</Small> : null}
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** A list in a card: numbered steps, things to do, or things to avoid. */
function Steps({ items, kind }: { items: string[]; kind: 'numbered' | 'do' | 'avoid' }) {
  return (
    <Card style={{ gap: space.md }}>
      {items.map((t, i) => (
        <Row key={i} style={{ alignItems: 'flex-start' }} gap={space.md}>
          {kind === 'numbered' ? (
            <View style={styles.stepNo}>
              <Text style={styles.stepNoText}>{i + 1}</Text>
            </View>
          ) : (
            <Ionicons name={kind === 'do' ? 'checkmark-sharp' : 'close-sharp'} size={20} color={kind === 'do' ? colors.good : colors.danger} style={{ marginTop: 1, width: 24, textAlign: 'center' }} />
          )}
          <Body style={{ flex: 1 }}>{t}</Body>
        </Row>
      ))}
    </Card>
  );
}

function E1rmChart({ sessions }: { sessions: SetRow[][] }) {
  const pts = sessions
    .slice(0, 12)
    .reverse()
    .map((s) => ({ t: s[0].created_at, v: bestE1rm(s) }));
  // Nothing to chart when no session carried any weight.
  if (pts.length < 2 || pts.every((p) => p.v === 0)) return null;
  const W = 300;
  const H = 90;
  const pad = 10;
  const min = Math.min(...pts.map((p) => p.v));
  const max = Math.max(...pts.map((p) => p.v));
  const span = Math.max(1, max - min);
  const x = (i: number) => pad + (i * (W - 2 * pad)) / (pts.length - 1);
  const y = (val: number) => H - pad - ((val - min) / span) * (H - 2 * pad);
  const poly = pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ');
  return (
    <View style={{ gap: 4 }} accessibilityLabel={`Estimated one-rep max went from ${Math.round(pts[0].v)} to ${Math.round(pts[pts.length - 1].v)} kilograms over ${pts.length} sessions`}>
      <Label>Estimated one-rep max</Label>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke={colors.line} strokeWidth={1} />
        <Polyline points={poly} fill="none" stroke={colors.text} strokeWidth={2.5} strokeLinejoin="miter" strokeLinecap="square" />
        {pts.map((p, i) => (
          <Circle key={i} cx={x(i)} cy={y(p.v)} r={3.5} fill={colors.surface} stroke={colors.text} strokeWidth={2} />
        ))}
      </Svg>
      <Row style={{ justifyContent: 'space-between' }}>
        <Small>{Math.round(pts[0].v)} kg first</Small>
        <Small style={{ color: colors.text }}>{Math.round(pts[pts.length - 1].v)} kg now</Small>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  chips: { gap: space.sm, paddingHorizontal: space.lg },
  // Portrait photo of the whole machine: crop to 4:5 so the frame and lever arms stay in view.
  ownPhoto: { width: '100%', aspectRatio: 0.8, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.well },
  hero: { alignItems: 'center', backgroundColor: colors.well, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingVertical: space.sm },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44, borderTopWidth: 1, borderColor: colors.onPlatformMuted },
  care: { gap: 6, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.warn, backgroundColor: colors.warnTint },
  fold: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  trouble: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md },
  troubleHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  stepNo: { width: 24, height: 24, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  stepNoText: { fontFamily: fonts.displayBold, fontSize: 15, lineHeight: 17, color: colors.text, includeFontPadding: false },
  sets: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 24, color: colors.text, fontVariant: ['tabular-nums'], includeFontPadding: false },
});
