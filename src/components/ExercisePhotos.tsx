import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, radius, space } from '@/theme';
import { Segments } from './ui';

type Mode = 'start' | 'finish' | 'auto';
const MODES: { id: Mode; label: string }[] = [
  { id: 'start', label: 'Start' },
  { id: 'finish', label: 'Finish' },
  { id: 'auto', label: 'Auto' },
];

/**
 * Real photos of the start and finish of an exercise, in one frame at one crop so only the
 * movement differs. On Auto the two alternate, which is the exercise shown as a two-frame
 * demonstration: content, not decoration. The control sits under the photo so it never covers the
 * lifter. When the phone is set to remove animations, the photo holds on Start and changes with a
 * cut instead of a fade.
 */
export function ExercisePhotos({ photos }: { photos: number[] }) {
  const [mode, setMode] = useState<Mode>('auto');
  const [frame, setFrame] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (!alive || !on) return;
      setStill(true);
      setMode('start');
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
      setStill(on);
      if (on) setMode((m) => (m === 'auto' ? 'start' : m));
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (mode !== 'auto' || photos.length < 2) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % photos.length), 1600);
    return () => clearInterval(id);
  }, [mode, photos.length]);

  const shown = mode === 'auto' ? frame : mode === 'finish' ? Math.min(1, photos.length - 1) : 0;

  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.wrap}>
        <Image source={photos[shown]} style={styles.photo} contentFit="cover" transition={still ? 0 : 280} accessibilityLabel={`Exercise photo, ${shown === 0 ? 'start' : 'finish'} position`} />
      </View>
      {photos.length > 1 ? <Segments options={MODES} value={mode} onChange={setMode} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.well },
  // The source photos are 850 x 567.
  photo: { width: '100%', aspectRatio: 1.5 },
});
