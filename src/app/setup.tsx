import React, { useCallback, useState } from 'react';
import { Linking, Platform as Device, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Body, Button, Chip, ChipRow, H2, H3, LinkText, Platform, Row, Screen, Small } from '@/components/ui';
import { CARE_AREAS, type CareArea } from '@/data/gentle';
import { DEFAULT_PROFILE, EXPERIENCES, GOALS, loadProfile, PLACES, saveProfile, SCREENS, type Profile } from '@/lib/profile';
import { space } from '@/theme';

/**
 * About you: five answers the app adapts to. Shown once when the app is first opened, and again
 * from the Workout tab. Each question says under it what the chosen answer changes.
 */
export default function SetupScreen() {
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<Profile>(DEFAULT_PROFILE);
  // True until answers have been saved once: the screen then offers a way past it.
  const [first, setFirst] = useState(false);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadProfile(db).then((p) => {
        if (!alive) return;
        setFirst(p == null);
        if (p) setDraft(p);
      });
      return () => {
        alive = false;
      };
    }, [db])
  );

  const toggleCare = (id: CareArea) => setDraft((d) => ({ ...d, care: d.care.includes(id) ? d.care.filter((x) => x !== id) : [...d.care, id] }));
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const save = async (profile: Profile) => {
    setBusy(true);
    await saveProfile(db, profile);
    setBusy(false);
    leave();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        <Body>Five short questions, so the app explains as much as you need and no more. Under each one it says what your answer changes.</Body>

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
          <Small>
            {draft.care.length
              ? 'Workouts the app drafts leave out the movements that load these most, and an exercise that loads them says so. These are rules of thumb, not medical advice.'
              : 'No exercise is left out or marked.'}
          </Small>
        </View>

        <View style={{ gap: space.sm }}>
          <Question title="How much on each screen?" options={SCREENS} value={draft.simple ? 'simple' : 'full'} onChange={(id) => setDraft((d) => ({ ...d, simple: id === 'simple' }))} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>The size of the text follows the setting on your phone.</Small>
            {Device.OS === 'android' ? <LinkText title="Phone text size" onPress={() => Linking.sendIntent('android.settings.DISPLAY_SETTINGS').catch(() => Linking.openSettings())} /> : null}
          </Row>
        </View>

        <Platform>
          <H2>{first ? 'Ready to start' : 'Your answers'}</H2>
          <Body>{first ? 'You can change these at any time from the Workout tab.' : 'Saving changes how the app behaves from the next exercise you open.'}</Body>
          <Button title={first ? 'Start' : 'Save'} onPress={() => save(draft)} loading={busy} />
        </Platform>

        {first ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>Skipping uses the middle answers: some months of training, building muscle, a gym, nothing that needs care, everything on screen.</Small>
            <LinkText title="Skip for now" onPress={() => save(DEFAULT_PROFILE)} />
          </Row>
        ) : null}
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
});
