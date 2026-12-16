import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useClip } from '@/lib/clip/ClipProvider';
import { colors, radius, space } from '@/theme';
import { Button, Small } from './ui';

/** Banner showing whether the on-device recognition model is ready, downloading or failed. */
export function ModelStatus() {
  const clip = useClip();
  if (clip.status === 'ready') {
    return (
      <View style={[styles.bar, { borderColor: colors.good }]}>
        <Ionicons name="checkmark-sharp" size={18} color={colors.good} />
        <Small style={styles.text}>Recognition is ready on this phone. Photos never leave it.</Small>
      </View>
    );
  }
  if (clip.status === 'error') {
    return (
      <View style={[styles.bar, { borderColor: colors.danger, flexWrap: 'wrap' }]}>
        <Ionicons name="alert-sharp" size={18} color={colors.danger} />
        <Small style={styles.text}>
          The recognition model could not load{clip.error ? ` (${clip.error})` : ''}. The first download needs a connection. Check it and retry.
        </Small>
        <Button title="Retry" small variant="secondary" onPress={clip.reload} />
      </View>
    );
  }
  const files = Object.entries(clip.progress);
  const pct = files.length ? Math.round(files.reduce((a, [, p]) => a + p, 0) / files.length) : 0;
  return (
    <View style={[styles.bar, { borderColor: colors.warn, flexDirection: 'column', alignItems: 'stretch' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <ActivityIndicator color={colors.warn} size="small" />
        <Small style={styles.text}>
          {files.length ? `Downloading the recognition model: ${pct}%. About 100 MB, once, then it stays on the phone.` : 'Starting the recognition model…'}
        </Small>
      </View>
      {files.length > 0 ? (
        <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
          <View style={[styles.fill, { width: `${pct}%` }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, borderWidth: 1, backgroundColor: colors.surface },
  text: { color: colors.text, flex: 1 },
  track: { height: 6, backgroundColor: colors.surface2, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.warn },
});
