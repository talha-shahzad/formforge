import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Body, Button, Card, H1, H2, H3, Label, LinkText, Platform, Row, Screen, Small } from '@/components/ui';
import { exerciseName, variationsFor } from '@/data/catalog';
import { CARE_AREAS, CARE_EFFECT } from '@/data/gentle';
import { MACHINE_BY_ID } from '@/data/machines';
import { EXPERIENCES, GOALS, PLACES, profileSummary, SCREENS, useProfile, type Profile } from '@/lib/profile';
import { programmeInfo, sessionFor, WEEKS, type ProgrammeId } from '@/lib/programme';
import { colors, radius, space } from '@/theme';

/**
 * Your start: what the five answers lead to. One thing to do first, on the platform; what the answers
 * changed; and the other ways in, each saying where it goes. Shown when the setup is finished, and
 * from About you afterwards.
 */
export default function StartScreen() {
  const profile = useProfile();
  if (!profile) return <Screen />;

  const pick = recommend(profile);
  const label = <T extends string>(list: { id: T; label: string; effect: string }[], id: T) => list.find((x) => x.id === id)!;
  const changed = [
    { name: 'Guides', ...label(EXPERIENCES, profile.experience) },
    { name: 'Rests', ...label(GOALS, profile.goal) },
    { name: 'Suggestions', ...label(PLACES, profile.place) },
    profile.care.length
      ? { name: 'Care', label: profile.care.map((c) => CARE_AREAS.find((a) => a.id === c)!.label).join(', '), effect: profile.care.map((c) => CARE_EFFECT[c]).join(' ') }
      : { name: 'Care', label: 'Nothing', effect: 'No exercise is left out or marked.' },
    { name: 'Screens', ...label(SCREENS, profile.simple ? 'simple' : 'full') },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={{ gap: space.xs }}>
          <H1>Here is where to begin</H1>
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>{profileSummary(profile)}</Small>
            <LinkText title="Change" onPress={() => router.push('/setup')} />
          </Row>
        </View>

        {/* One recommendation: the single thing to do first. */}
        <View style={{ gap: space.sm }}>
          <Label>Start with this</Label>
          <Platform>
            <H2>{pick.title}</H2>
            <Body>{pick.why}</Body>
            {pick.programme ? <FirstSession id={pick.programme} profile={profile} /> : null}
            <Button title={pick.action} arrow onPress={pick.go} />
          </Platform>
          {pick.after ? <Small>{pick.after}</Small> : null}
        </View>

        {/* The other ways in, each with where it goes. */}
        <View style={{ gap: space.sm }}>
          <Label>Or go straight to</Label>
          {others(profile, pick.key).map((o) => (
            <Pressable key={o.key} onPress={o.go} accessibilityRole="button" android_ripple={{ color: 'rgba(242,239,232,0.10)' }} style={({ pressed }) => [styles.way, pressed && { opacity: 0.82 }]}>
              <Ionicons name={o.icon} size={24} color={colors.text} />
              <View style={{ flex: 1, gap: 2 }}>
                <H3>{o.title}</H3>
                <Small>{o.line}</Small>
              </View>
              <Ionicons name="chevron-forward" size={22} color={colors.accent} />
            </Pressable>
          ))}
        </View>

        {/* What each answer set, so nothing the app does later comes as a surprise. */}
        <View style={{ gap: space.sm }}>
          <Label>What your answers changed</Label>
          <Card style={{ gap: space.md }}>
            {changed.map((c) => (
              <View key={c.name} style={{ gap: 2 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Label>{c.name}</Label>
                  <Label style={{ color: colors.text }}>{c.label}</Label>
                </Row>
                <Small>{c.effect}</Small>
              </View>
            ))}
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}

type Way = { key: string; title: string; line: string; icon: React.ComponentProps<typeof Ionicons>['name']; go: () => void };
type Pick = { key: string; title: string; why: string; action: string; go: () => void; programme?: ProgrammeId; after?: string };

const toProgramme = (id: ProgrammeId) => () => router.push({ pathname: '/programme', params: { id } });

/** The one thing to do first, from where you train and how long you have trained. */
function recommend(p: Profile): Pick {
  const after = `${WEEKS} weeks, planned into your week on the days you choose. Each day it says which exercises, how many sets and reps, and the weight to use.`;
  if (p.place === 'home') {
    return {
      key: 'home',
      programme: 'women_home',
      title: programmeInfo('women_home').name,
      why: 'Eight weeks at home with no machines: your body weight, and dumbbells or a kettlebell if you have them. Here is the first session.',
      action: 'Choose your days',
      go: toProgramme('women_home'),
      after,
    };
  }
  if (p.experience === 'new') {
    return {
      key: 'gym',
      programme: 'gym',
      title: programmeInfo('gym').name,
      why: 'Eight weeks on machines, which guide the weight so you only have to push or pull. Here is the first session.',
      action: 'Choose your days',
      go: toProgramme('gym'),
      after,
    };
  }
  return {
    key: 'build',
    title: 'Build a workout',
    why: 'Pick the muscles for today and the app drafts a workout from the gym machines, with the weight for each exercise from what you lifted last time.',
    action: 'Build today’s workout',
    go: () => router.push('/workout/plan'),
  };
}

/** Everything else worth knowing on day one, minus what is already recommended. */
function others(p: Profile, chosen: string): Way[] {
  const gentleFirst = p.experience === 'new' || p.care.length > 0;
  const list: Way[] = [
    { key: 'gentle', icon: 'leaf-outline', title: 'Gentle exercises', line: 'Easy beginner moves, sorted by what you have: no equipment, dumbbells, a kettlebell, bands or machines.', go: () => router.push('/gentle') },
    { key: 'gym', icon: 'calendar-outline', title: programmeInfo('gym').name, line: 'Eight weeks on gym machines for someone starting out.', go: toProgramme('gym') },
    { key: 'home', icon: 'home-outline', title: programmeInfo('women_home').name, line: 'Eight weeks at home, with no machines.', go: toProgramme('women_home') },
    { key: 'build', icon: 'construct-outline', title: 'Build a workout', line: 'Pick muscles and the app drafts today’s workout.', go: () => router.push('/workout/plan') },
    { key: 'scan', icon: 'scan-outline', title: 'Scan a machine', line: 'Point the camera at a machine to find out what it is and how to use it.', go: () => router.navigate('/(tabs)/scan') },
    { key: 'library', icon: 'barbell-outline', title: 'The library', line: 'Every machine and exercise, with photos, steps and a figure doing it.', go: () => router.navigate('/(tabs)') },
  ];
  // Only the programme that fits where you train is offered beside the recommendation.
  const skip = new Set([chosen, p.place === 'home' ? 'gym' : 'home']);
  const kept = list.filter((w) => !skip.has(w.key));
  return gentleFirst ? kept : [...kept.filter((w) => w.key !== 'gentle'), kept.find((w) => w.key === 'gentle')!];
}

/** Week one's first session, as a short list: what each exercise is and how much of it. */
function FirstSession({ id, profile }: { id: ProgrammeId; profile: Profile }) {
  const session = sessionFor(id, 'A', 1, null, profile.care);
  return (
    <View style={styles.session}>
      <Label>Week 1 · session A</Label>
      {session.items.map((item) => {
        const v = item.variationId ? variationsFor(item.machineId).find((x) => x.id === item.variationId) : variationsFor(item.machineId)[0];
        const name = v ? exerciseName(v) : MACHINE_BY_ID[item.machineId]?.name;
        return (
          <Row key={`${item.machineId}|${item.variationId}`} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Body style={{ flex: 1 }} numberOfLines={1}>
              {name}
            </Body>
            <Body>
              {item.sets} × {item.reps}
              {item.each ? ' each side' : ''}
            </Body>
          </Row>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  session: { gap: 4, paddingVertical: space.sm, borderTopWidth: 2, borderBottomWidth: 2, borderColor: colors.onPlatform },
  way: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    minHeight: 64,
    overflow: 'hidden',
  },
});
