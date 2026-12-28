import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Linking, Platform as Device, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, Button, Chip, ChipRow, H1, H2, H3, Label, LinkText, Platform, Row, Screen, Small } from '@/components/ui';
import { CARE_AREAS, CARE_EFFECT, type CareArea } from '@/data/gentle';
import { DEFAULT_PROFILE, EXPERIENCES, GOALS, loadProfile, PLACES, saveProfile, SCREENS, type Profile } from '@/lib/profile';
import { colors, radius, space } from '@/theme';

/**
 * About you: five answers the app adapts to.
 *
 * The first time, it is a flow: one question to a screen, every answer with what it changes written
 * under it, and at the end a page that says what to do next. Opened again from the Workout tab, the
 * same answers are one page to change and save.
 */
export default function SetupScreen() {
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<Profile>(DEFAULT_PROFILE);
  // Null until the stored answers are read: true when there are none yet.
  const [first, setFirst] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadProfile(db).then((p) => {
        if (!alive) return;
        setFirst((f) => f ?? p == null);
        if (p) setDraft(p);
      });
      return () => {
        alive = false;
      };
    }, [db])
  );

  const save = async (profile: Profile, then: () => void) => {
    setBusy(true);
    await saveProfile(db, profile);
    setBusy(false);
    then();
  };
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  if (first === null) return <Screen />;
  if (first) {
    return (
      <Steps
        draft={draft}
        setDraft={setDraft}
        busy={busy}
        onDone={() => save(draft, () => router.replace('/start'))}
        onSkip={() => save(DEFAULT_PROFILE, leave)}
      />
    );
  }
  return <AllAnswers draft={draft} setDraft={setDraft} busy={busy} onSave={() => save(draft, leave)} />;
}

type Option = { id: string; label: string; effect: string };
type Step = { title: string; hint: string; options: Option[]; multi?: boolean };

const CARE_OPTIONS: Option[] = [...CARE_AREAS.map((a) => ({ id: a.id, label: a.label, effect: CARE_EFFECT[a.id] })), { id: 'none', label: 'Nothing', effect: 'No exercise is left out or marked.' }];

const STEPS: Step[] = [
  { title: 'How long have you trained?', hint: 'Sets how much the app explains.', options: EXPERIENCES },
  { title: 'What are you training for?', hint: 'Sets how long you rest between sets.', options: GOALS },
  { title: 'Where do you train?', hint: 'Sets which exercises the app suggests first.', options: PLACES },
  { title: 'Does anything need care?', hint: 'Pick any that apply. Rules of thumb, not medical advice.', options: CARE_OPTIONS, multi: true },
  { title: 'How much on each screen?', hint: 'You can change this, and every answer here, from the Workout tab.', options: SCREENS },
];

/** The answer a step holds now, as option ids. */
function picked(step: number, d: Profile): string[] {
  if (step === 0) return [d.experience];
  if (step === 1) return [d.goal];
  if (step === 2) return [d.place];
  if (step === 3) return d.care.length ? d.care : ['none'];
  return [d.simple ? 'simple' : 'full'];
}

function choose(step: number, id: string, d: Profile): Profile {
  if (step === 0) return { ...d, experience: id as Profile['experience'] };
  if (step === 1) return { ...d, goal: id as Profile['goal'] };
  if (step === 2) return { ...d, place: id as Profile['place'] };
  if (step === 3) {
    if (id === 'none') return { ...d, care: [] };
    const area = id as CareArea;
    return { ...d, care: d.care.includes(area) ? d.care.filter((x) => x !== area) : [...d.care, area] };
  }
  return { ...d, simple: id === 'simple' };
}

/** The first run: one question at a time, with the way back and the way on always in the same place. */
function Steps({ draft, setDraft, busy, onDone, onSkip }: { draft: Profile; setDraft: (f: (d: Profile) => Profile) => void; busy: boolean; onDone: () => void; onSkip: () => void }) {
  const [step, setStep] = useState(0);
  const { bottom } = useSafeAreaInsets();
  const q = STEPS[step];
  const chosen = picked(step, draft);
  const last = step === STEPS.length - 1;

  // The phone's back button goes back a question before it leaves the flow.
  useEffect(() => {
    if (step === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep((s) => s - 1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.steps}>
        <View style={{ gap: space.sm }}>
          <Label>
            Question {step + 1} of {STEPS.length}
          </Label>
          <View style={styles.progress} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: STEPS.length, now: step + 1 }}>
            {STEPS.map((_, i) => (
              <View key={i} style={[styles.tick, i <= step && { backgroundColor: colors.accent }]} />
            ))}
          </View>
        </View>
        <View style={{ gap: space.xs }}>
          <H1>{q.title}</H1>
          <Small>{q.hint}</Small>
        </View>
        <View style={{ gap: space.sm }} accessibilityRole={q.multi ? undefined : 'radiogroup'}>
          {q.options.map((o) => (
            <OptionCard key={o.id} option={o} multi={q.multi} on={chosen.includes(o.id)} onPress={() => setDraft((d) => choose(step, o.id, d))} />
          ))}
        </View>
        {step === 4 && Device.OS === 'android' ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>The size of the text follows the setting on your phone.</Small>
            <LinkText title="Phone text size" onPress={() => Linking.sendIntent('android.settings.DISPLAY_SETTINGS').catch(() => Linking.openSettings())} />
          </Row>
        ) : null}
      </ScrollView>

      {/* The way on stays at the bottom of the screen, where the thumb is. */}
      <View style={[styles.bar, { paddingBottom: bottom + space.md }]}>
        {step === 0 ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>Skipping answers for you: some months of training, building muscle, a gym.</Small>
            <LinkText title="Skip" onPress={onSkip} />
          </Row>
        ) : null}
        <Row gap={space.sm}>
          {step > 0 ? <Button title="Back" variant="secondary" onPress={() => setStep((s) => s - 1)} style={{ flex: 1 }} /> : null}
          <Button title={last ? 'See your start' : 'Next'} arrow onPress={() => (last ? onDone() : setStep((s) => s + 1))} loading={busy} style={{ flex: 2 }} />
        </Row>
      </View>
    </Screen>
  );
}

/** One answer as a full-width card: its name and, always visible, what choosing it changes. */
function OptionCard({ option, on, multi, onPress }: { option: Option; on: boolean; multi?: boolean; onPress: () => void }) {
  const icon = multi ? (on ? 'checkbox' : 'square-outline') : on ? 'radio-button-on' : 'radio-button-off';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: on } : { selected: on }}
      android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
      style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && { opacity: 0.85 }]}>
      <Ionicons name={icon} size={24} color={on ? colors.accent : colors.faint} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 3 }}>
        <H3>{option.label}</H3>
        <Small style={on ? { color: colors.text } : undefined}>{option.effect}</Small>
      </View>
    </Pressable>
  );
}

/** Opened again later: every answer on one page, to change and save. */
function AllAnswers({ draft, setDraft, busy, onSave }: { draft: Profile; setDraft: (f: (d: Profile) => Profile) => void; busy: boolean; onSave: () => void }) {
  const toggleCare = (id: CareArea) => setDraft((d) => ({ ...d, care: d.care.includes(id) ? d.care.filter((x) => x !== id) : [...d.care, id] }));
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        <Body>Under each question it says what your answer changes.</Body>

        <Question title="How long have you trained?" options={EXPERIENCES} value={draft.experience} onChange={(experience) => setDraft((d) => ({ ...d, experience }))} />
        <Question title="What are you training for?" options={GOALS} value={draft.goal} onChange={(goal) => setDraft((d) => ({ ...d, goal }))} />
        <Question title="Where do you train?" options={PLACES} value={draft.place} onChange={(place) => setDraft((d) => ({ ...d, place }))} />

        <View style={{ gap: space.sm }}>
          <H3>Does anything need care?</H3>
          <ChipRow>
            {CARE_AREAS.map((a) => (
              <Chip key={a.id} label={a.label} active={draft.care.includes(a.id)} onPress={() => toggleCare(a.id)} />
            ))}
            <Chip label="Nothing" active={draft.care.length === 0} onPress={() => setDraft((d) => ({ ...d, care: [] }))} />
          </ChipRow>
          <Small>{draft.care.length ? `${draft.care.map((c) => CARE_EFFECT[c]).join(' ')} These are rules of thumb, not medical advice.` : 'No exercise is left out or marked.'}</Small>
        </View>

        <View style={{ gap: space.sm }}>
          <Question title="How much on each screen?" options={SCREENS} value={draft.simple ? 'simple' : 'full'} onChange={(id) => setDraft((d) => ({ ...d, simple: id === 'simple' }))} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>The size of the text follows the setting on your phone.</Small>
            {Device.OS === 'android' ? <LinkText title="Phone text size" onPress={() => Linking.sendIntent('android.settings.DISPLAY_SETTINGS').catch(() => Linking.openSettings())} /> : null}
          </Row>
        </View>

        <Platform>
          <H2>Your answers</H2>
          <Body>Saving changes how the app behaves from the next exercise you open.</Body>
          <Button title="Save" onPress={onSave} loading={busy} />
        </Platform>
        <Row style={{ justifyContent: 'space-between' }}>
          <Small style={{ flex: 1 }}>What the app suggests for these answers, and where to begin.</Small>
          <LinkText title="See your start" onPress={() => router.push('/start')} />
        </Row>
      </ScrollView>
    </Screen>
  );
}

/** One question: its choices as chips, and under them what the chosen one changes. */
function Question<T extends string>({ title, options, value, onChange }: { title: string; options: { id: T; label: string; effect: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <View style={{ gap: space.sm }}>
      <H3>{title}</H3>
      <ChipRow>
        {options.map((o) => (
          <Chip key={o.id} label={o.label} active={o.id === value} onPress={() => onChange(o.id)} />
        ))}
      </ChipRow>
      <Small>{options.find((o) => o.id === value)?.effect}</Small>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  steps: { padding: space.lg, gap: space.xl, paddingBottom: space.xl },
  progress: { flexDirection: 'row', gap: 4 },
  tick: { flex: 1, height: 4, backgroundColor: colors.line },
  option: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.accentTint },
  bar: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
});
