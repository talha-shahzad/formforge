import React, { useCallback, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { MachineThumb } from '@/components/MachineThumb';
import { MachinePicker } from '@/components/MachinePicker';
import { ModelStatus } from '@/components/ModelStatus';
import { Body, Button, Card, H2, H3, Label, LinkText, Pill, Platform, Row, Screen, ScreenTitle, Small } from '@/components/ui';
import { MACHINE_BY_ID } from '@/data/machines';
import { MUSCLES } from '@/data/muscles';
import { useClip } from '@/lib/clip/ClipProvider';
import { addReferenceEmbedding, deleteGymProfile, getGymProfiles, getReferenceEmbeddings, setActiveGym, type GymProfileRow } from '@/lib/db';
import { relativeDays } from '@/lib/format';
import { pickPhoto } from '@/lib/photos';
import { classify, isUnsure, prepareForClip, type Reading } from '@/lib/vision';
import { colors, radius, space } from '@/theme';

type Result = { uri: string; vec: number[]; reading: Reading };

/** One line of the answer: a machine, and whether it is a look-alike of the line above it. */
type Line = { machineId: string; score: number | null };

/** The likeliest machine, the stations that look the same as it, then the next two guesses. */
function linesOf(reading: Reading): Line[] {
  const [first, ...rest] = reading.candidates;
  if (!first) return [];
  return [
    { machineId: first.machineId, score: first.score },
    ...first.alike.slice(0, 2).map((machineId) => ({ machineId, score: null })),
    ...rest.slice(0, 2).map((c) => ({ machineId: c.machineId, score: c.score })),
  ];
}

export default function ScanScreen() {
  const db = useSQLiteContext();
  const clip = useClip();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [gyms, setGyms] = useState<GymProfileRow[]>([]);
  const [teachPicker, setTeachPicker] = useState(false);

  const refreshGyms = useCallback(async () => setGyms(await getGymProfiles(db)), [db]);
  useFocusEffect(
    useCallback(() => {
      refreshGyms();
    }, [refreshGyms])
  );

  const identify = async (source: 'camera' | 'library') => {
    const uri = await pickPhoto(source);
    if (!uri) return;
    setResult(null);
    try {
      setBusy('Preparing the photo…');
      const prepared = await prepareForClip(uri);
      setBusy('Looking at the photo. This takes a few seconds, longer on an older phone…');
      const [vec] = await clip.embedImages([prepared.dataUrl]);
      const refs = await getReferenceEmbeddings(db);
      setResult({ uri: prepared.uri, vec, reading: classify(vec, refs) });
    } catch (e: any) {
      Alert.alert('Could not identify the machine', e?.message ?? 'Try again with another photo.');
    } finally {
      setBusy(null);
    }
  };

  const teach = async (machineId: string) => {
    if (!result) return;
    await addReferenceEmbedding(db, machineId, result.vec);
    setTeachPicker(false);
    Alert.alert('Saved', `This photo is now a reference for ${MACHINE_BY_ID[machineId].name}. Future photos of it will match more confidently.`);
    router.push({ pathname: '/machine/[id]', params: { id: machineId } });
  };

  // Tapping the right machine opens it and keeps this photo as a reference for it, so the app
  // learns this gym's machines from being used.
  const confirm = async (machineId: string) => {
    if (result) await addReferenceEmbedding(db, machineId, result.vec);
    router.push({ pathname: '/machine/[id]', params: { id: machineId } });
  };

  const lines = result ? linesOf(result.reading) : [];
  const uncertain = !!result && isUnsure(result.reading);
  const ready = clip.status === 'ready';

  return (
    <Screen shield>
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <ScreenTitle title="Scan" />
        <View style={styles.body}>
          <ModelStatus />

          <Platform>
            <H2>Identify a machine</H2>
            <Body>Photograph one machine, filling the middle of the frame. The photo is compared on your phone against the library.</Body>
            <Row>
              <Button title="Camera" onPress={() => identify('camera')} loading={!!busy} disabled={!ready} style={{ flex: 1 }} />
              <Button title="Photo library" variant="secondary" onPress={() => identify('library')} disabled={!ready || !!busy} style={{ flex: 1 }} />
            </Row>
            {busy ? <Small>{busy}</Small> : null}
          </Platform>

          {result ? (
            <View style={{ gap: space.sm }}>
              <H3>{uncertain ? 'Which one is it?' : 'Best match'}</H3>
              <Image source={{ uri: result.uri }} style={styles.preview} resizeMode="cover" accessibilityLabel="The photo you took" />
              {uncertain ? (
                <View style={styles.warnBox}>
                  <Small style={{ color: colors.text }}>Not sure about this one. These are the closest. If none is right, the shot may be too far away or too dark, or the machine is not in the library: pick it below.</Small>
                </View>
              ) : null}
              <Small>Tap the right machine. The app keeps this photo as a reference, so it knows your gym's version next time.</Small>
              {lines.map((m, i) => {
                const machine = MACHINE_BY_ID[m.machineId];
                const lead = i === 0 && !uncertain;
                return (
                  <Pressable
                    key={m.machineId}
                    onPress={() => confirm(m.machineId)}
                    accessibilityRole="button"
                    accessibilityHint="Opens this machine and saves the photo as a reference for it"
                    android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
                    style={({ pressed }) => [styles.match, lead && { borderColor: colors.accent }, pressed && { opacity: 0.82 }]}>
                    <MachineThumb machine={machine} width={96} height={68} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <H3 style={{ flex: 1 }} numberOfLines={2}>
                          {machine.name}
                        </H3>
                        {m.score != null ? <Pill text={`${Math.round(m.score * 100)}%`} tone={lead ? 'accent' : 'muted'} /> : null}
                      </Row>
                      {m.score != null ? (
                        <View style={styles.bar}>
                          <View style={[styles.barFill, { width: `${Math.round(m.score * 100)}%`, backgroundColor: lead ? colors.accent : colors.faint }]} />
                        </View>
                      ) : null}
                      {/* A station with no figure of its own shares the one above: a photo cannot tell them apart. */}
                      <Small numberOfLines={1}>{m.score != null ? machine.primary.map((p) => MUSCLES[p].name).join(', ') : 'Looks the same in a photo'}</Small>
                    </View>
                  </Pressable>
                );
              })}
              <Button title="None of these: pick the machine" variant="secondary" onPress={() => setTeachPicker(true)} />
            </View>
          ) : null}

          <View style={{ gap: space.sm }}>
            <H3>Scan your gym</H3>
            <Card style={{ gap: space.md }}>
              <Body>Take a wide photo of the gym floor. The app cuts it into five tiles, lists the machines it is confident about for you to confirm, and then builds workouts only from equipment you have.</Body>
              <Button title="Scan a gym photo" variant="secondary" arrow onPress={() => router.push('/scan/gym')} disabled={!ready} />
            </Card>
          </View>

          <View style={{ gap: space.sm }}>
            <H3>Saved gyms</H3>
            {gyms.length === 0 ? <Small>No gyms saved yet. Scan one above and it appears here.</Small> : null}
            {gyms.map((g) => {
              const ids = JSON.parse(g.machine_ids) as string[];
              return (
                <Card key={g.id} style={{ gap: 6 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <H3 style={{ flex: 1 }} numberOfLines={1}>
                      {g.name}
                    </H3>
                    {g.is_active ? <Pill text="In use" tone="good" /> : null}
                  </Row>
                  <Label>
                    {ids.length} machines · scanned {relativeDays(g.created_at)}
                  </Label>
                  <Small numberOfLines={2}>{ids.map((id) => MACHINE_BY_ID[id]?.name ?? id).join(', ')}</Small>
                  <Row style={{ justifyContent: 'flex-end', marginTop: space.sm }} gap={space.xl}>
                    {!g.is_active ? <LinkText title="Use this gym" onPress={async () => { await setActiveGym(db, g.id); refreshGyms(); }} /> : null}
                    <LinkText
                      title="Delete"
                      tone="danger"
                      onPress={() =>
                        Alert.alert('Delete this gym?', `${g.name} and its list of ${ids.length} machines are removed. Your logged sets are kept.`, [
                          { text: 'Keep it', style: 'cancel' },
                          { text: 'Delete gym', style: 'destructive', onPress: async () => { await deleteGymProfile(db, g.id); refreshGyms(); } },
                        ])
                      }
                    />
                  </Row>
                </Card>
              );
            })}
          </View>
        </View>
      </ScrollView>
      <MachinePicker visible={teachPicker} onClose={() => setTeachPicker(false)} onPick={teach} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xl },
  preview: { width: '100%', height: 200, borderRadius: radius.lg, backgroundColor: colors.well },
  warnBox: { padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.warn, backgroundColor: colors.warnTint },
  match: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  bar: { height: 6, backgroundColor: colors.surface2, overflow: 'hidden' },
  barFill: { height: 6 },
});
