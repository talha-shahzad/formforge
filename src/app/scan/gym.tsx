import React, { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSQLiteContext } from 'expo-sqlite';
import { MachineThumb } from '@/components/MachineThumb';
import { MachinePicker } from '@/components/MachinePicker';
import { ModelStatus } from '@/components/ModelStatus';
import { Body, Button, Card, Chip, ChipRow, H2, H3, Label, Platform, Row, Screen, Small } from '@/components/ui';
import { MACHINE_BY_ID, MACHINES } from '@/data/machines';
import { useClip } from '@/lib/clip/ClipProvider';
import { getReferenceEmbeddings, saveGymProfile } from '@/lib/db';
import { pickPhoto } from '@/lib/photos';
import { aggregateScan, classify, makeTiles, SURE, type Detection } from '@/lib/vision';
import { colors, radius, space, touch } from '@/theme';

type Photo = { preview: string; detections: Detection[]; tiles: number };

export default function GymScanScreen() {
  const db = useSQLiteContext();
  const clip = useClip();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [name, setName] = useState('My gym');
  const [picker, setPicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const scan = async (source: 'camera' | 'library') => {
    const uri = await pickPhoto(source);
    if (!uri) return;
    try {
      setProgress('Cutting the photo into tiles…');
      const { tiles, preview } = await makeTiles(uri);
      const refs = await getReferenceEmbeddings(db);
      setProgress(`Looking at tile 1 of ${tiles.length}…`);
      const vecs = await clip.embedImages(
        tiles.map((t) => t.dataUrl),
        (done, total) => setProgress(`Looking at tile ${Math.min(done + 1, total)} of ${total}…`)
      );
      const results = vecs.map((v) => classify(v, refs));
      const detections = aggregateScan(tiles, results);
      setPhotos((p) => [...p, { preview, detections, tiles: tiles.length }]);
      setSelected((s) => [...new Set([...s, ...detections.filter((d) => d.confidence >= SURE).map((d) => d.machineId)])]);
    } catch (e: any) {
      Alert.alert('The scan did not finish', e?.message ?? 'Try again with another photo.');
    } finally {
      setProgress(null);
    }
  };

  const allDetections = useMemo(() => {
    const map = new Map<string, Detection>();
    for (const p of photos) for (const d of p.detections) if ((map.get(d.machineId)?.confidence ?? 0) < d.confidence) map.set(d.machineId, d);
    return [...map.values()].sort((a, b) => b.confidence - a.confidence);
  }, [photos]);

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const save = async () => {
    if (!selected.length) {
      Alert.alert('No machines selected', 'Keep at least one machine to save this gym.');
      return;
    }
    setSaving(true);
    try {
      await saveGymProfile(db, name.trim() || 'My gym', selected);
      Alert.alert('Gym saved', `${selected.length} machines. Build a workout from it now?`, [
        { text: 'Later', onPress: () => router.back() },
        { text: 'Build workout', onPress: () => router.replace('/workout/plan') },
      ]);
    } finally {
      setSaving(false);
    }
  };

  const manual = MACHINES.filter((m) => selected.includes(m.id) && !allDetections.some((d) => d.machineId === m.id));
  const ready = clip.status === 'ready';

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <ModelStatus />

        {photos.length === 0 ? (
          // Until there is a photo, taking one is the only thing to do here, so it stands on the platform.
          <Platform>
            <H2>1. Photograph the floor</H2>
            <Body>Wide shots work best, taken from standing height with machines in full view. Each photo takes up to a minute to read. Add photos from different corners to cover the whole gym.</Body>
            <Row>
              <Button title="Camera" onPress={() => scan('camera')} loading={!!progress} disabled={!ready} style={{ flex: 1 }} />
              <Button title="Photo library" variant="secondary" onPress={() => scan('library')} disabled={!ready || !!progress} style={{ flex: 1 }} />
            </Row>
            {progress ? <Small>{progress}</Small> : null}
          </Platform>
        ) : (
          <View style={{ gap: space.sm }}>
            <H3>1. Photograph the floor</H3>
            <Card style={{ gap: space.md }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                {photos.map((p, i) => (
                  <View key={i} style={{ gap: 4 }}>
                    <Image source={{ uri: p.preview }} style={styles.thumb} resizeMode="cover" accessibilityLabel={`Gym photo ${i + 1}`} />
                    <Small>
                      {p.detections.length} found in {p.tiles} tiles
                    </Small>
                  </View>
                ))}
              </ScrollView>
              {/* With a photo in, saving the gym is the main action; adding more photos steps back. */}
              <Row>
                <Button title="Add from camera" small variant="secondary" onPress={() => scan('camera')} loading={!!progress} disabled={!ready} style={{ flex: 1, minHeight: 48 }} />
                <Button title="Add from library" small variant="secondary" onPress={() => scan('library')} disabled={!ready || !!progress} style={{ flex: 1, minHeight: 48 }} />
              </Row>
              {progress ? <Small style={{ color: colors.text }}>{progress}</Small> : null}
            </Card>
          </View>
        )}

        {photos.length > 0 ? (
          <View style={{ gap: space.sm }}>
            <H3>2. Confirm what is there</H3>
            <Small>Tap a machine to keep or drop it. Detection is approximate and machines that look alike get mixed up, so trust your eyes over the percentage.</Small>
            {allDetections.length === 0 ? (
              <View style={styles.warnBox}>
                <Small style={{ color: colors.text }}>No machine was recognised with enough confidence. Take a closer photo, or add machines by hand below.</Small>
              </View>
            ) : null}
            {allDetections.map((d) => {
              const m = MACHINE_BY_ID[d.machineId];
              const on = selected.includes(d.machineId);
              return (
                <Pressable
                  key={d.machineId}
                  onPress={() => toggle(d.machineId)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
                  style={({ pressed }) => [styles.det, on && { borderColor: colors.accent, backgroundColor: colors.accentTint }, pressed && { opacity: 0.82 }]}>
                  <MachineThumb machine={m} width={78} height={54} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <H3 numberOfLines={1}>{m.name}</H3>
                    <Small>
                      {Math.round(d.confidence * 100)}% sure · seen in {d.tileLabels.length} tile{d.tileLabels.length === 1 ? '' : 's'}
                    </Small>
                    {d.alike.length ? <Small numberOfLines={2}>Could also be: {d.alike.map((id) => MACHINE_BY_ID[id]?.name ?? id).join(', ')}</Small> : null}
                  </View>
                  {/* Kept machines carry a tick as well as the yellow outline, so the state does not rest on colour alone. */}
                  <View style={[styles.check, on && { backgroundColor: colors.accent, borderColor: colors.accent }]}>{on ? <Ionicons name="checkmark-sharp" size={18} color={colors.accentText} /> : null}</View>
                </Pressable>
              );
            })}
            {manual.length > 0 ? (
              <View style={{ gap: 6, marginTop: space.sm }}>
                <Label>Added by you. Tap to remove</Label>
                <ChipRow>
                  {manual.map((m) => (
                    <Chip key={m.id} label={m.name} active onPress={() => toggle(m.id)} />
                  ))}
                </ChipRow>
              </View>
            ) : null}
            <Button title="Add a machine the scan missed" variant="secondary" onPress={() => setPicker(true)} />
          </View>
        ) : null}

        {photos.length > 0 ? (
          <Platform>
            <H2>3. Save this gym</H2>
            <View style={{ gap: 6 }}>
              <Label>Gym name</Label>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="My gym"
                placeholderTextColor={colors.onPlatformMuted}
                selectionColor={colors.onPlatformMuted}
                cursorColor={colors.onPlatform}
                accessibilityLabel="Gym name"
                style={styles.input}
              />
            </View>
            <Button title={`Save ${selected.length} machine${selected.length === 1 ? '' : 's'}`} arrow onPress={save} loading={saving} disabled={selected.length === 0} />
          </Platform>
        ) : null}
      </ScrollView>
      <MachinePicker
        visible={picker}
        onClose={() => setPicker(false)}
        exclude={selected}
        onPick={(id) => {
          setPicker(false);
          setSelected((s) => [...s, id]);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  thumb: { width: 150, height: 100, borderRadius: radius.md, backgroundColor: colors.well },
  warnBox: { padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.warn, backgroundColor: colors.warnTint },
  det: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  check: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginRight: space.xs },
  input: { height: touch, borderRadius: radius.md, borderWidth: 2, borderColor: colors.onPlatform, color: colors.onPlatform, paddingHorizontal: 14, fontSize: 16 },
});
