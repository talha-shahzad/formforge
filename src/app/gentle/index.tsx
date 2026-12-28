import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Body, H1, H3, Label, Small } from '@/components/ui';
import { sourceFor } from '@/data/catalog';
import { CARE_AREAS, GENTLE_KINDS, gentleWays, leftOut, type GentleKind } from '@/data/gentle';
import { listOf } from '@/lib/format';
import { useProfile } from '@/lib/profile';
import { colors, radius, space } from '@/theme';

/** The exercise whose photo stands for each kind on its card. Without one, the first exercise that has a photo. */
const COVER: Partial<Record<GentleKind, string>> = { bodyweight: 'bodyweight_squat', dumbbell: 'dumbbell_squat', kettlebell: 'goblet_squat', band: 'monster_walk' };

/**
 * Gentle exercises, step one: what do you have? Each kind of equipment is its own list, so there is
 * one choice to make here and nothing to switch on or off.
 */
export default function GentleScreen() {
  const profile = useProfile();
  const care = profile?.care ?? [];
  const home = profile?.place === 'home';
  // Where you train leads: at home, the kinds you can own come first.
  const sections = [
    { title: 'At home or anywhere', kinds: GENTLE_KINDS.filter((k) => !k.gym) },
    { title: 'At a gym', kinds: GENTLE_KINDS.filter((k) => k.gym) },
  ];
  if (!home) sections.reverse();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.page}>
      <View style={{ gap: space.sm }}>
        <H1>What do you have?</H1>
        <Body>Gentle exercises are beginner moves with no jumping, throwing or heavy lifting overhead. Pick what you have to train with and you see only the exercises you can do with it.</Body>
        {care.length ? (
          <Small>
            Exercises that load your {listOf(care.map((c) => CARE_AREAS.find((a) => a.id === c)!.label.toLowerCase()))} most are left out, from your answers in About you.
          </Small>
        ) : null}
      </View>

      {sections.map((section) => (
        <View key={section.title} style={{ gap: space.sm }}>
          <Label>{section.title}</Label>
          {section.kinds.map((kind) => {
            const ways = gentleWays(kind.id).filter((w) => !leftOut(w.machineId, w.variation.id, care));
            const cover = ways.find((w) => w.variation.id === COVER[kind.id]) ?? ways.find((w) => sourceFor(w.variation)?.photos[0] != null);
            const photo = cover ? sourceFor(cover.variation)?.photos[0] : undefined;
            return (
              <Pressable
                key={kind.id}
                onPress={() => router.push({ pathname: '/gentle/[kind]', params: { kind: kind.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${kind.name}, ${ways.length} exercises`}
                android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.82 }]}>
                {photo != null ? <Image source={photo} style={styles.photo} contentFit="cover" /> : <View style={styles.photo} />}
                <View style={{ flex: 1, gap: 3 }}>
                  <H3>{kind.name}</H3>
                  <Small>{kind.about}</Small>
                  <Label style={{ color: colors.text, marginTop: 2 }}>{ways.length} exercises</Label>
                </View>
                <Ionicons name="chevron-forward" size={22} color={colors.accent} />
              </Pressable>
            );
          })}
        </View>
      ))}
      <Small>Rules of thumb for this app, not medical advice. Stop any exercise that hurts.</Small>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  card: {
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
  photo: { width: 96, height: 64, borderRadius: radius.md, backgroundColor: colors.well },
});
