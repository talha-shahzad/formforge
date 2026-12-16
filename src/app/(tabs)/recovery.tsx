import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { BodyMap } from '@/components/BodyMap';
import { Body, Button, Card, H2, H3, Label, Platform, Row, Screen, ScreenTitle, Small } from '@/components/ui';
import { getRecentSets, type SetRow } from '@/lib/db';
import { hours, relativeDays } from '@/lib/format';
import { computeRecovery, fatigueColor } from '@/lib/recovery';
import { colors, radius, space } from '@/theme';

export default function RecoveryScreen() {
  const db = useSQLiteContext();
  const [sets, setSets] = useState<SetRow[]>([]);
  const [now, setNow] = useState(Date.now());

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setSets(await getRecentSets(db, Date.now() - 14 * 86_400_000));
        setNow(Date.now());
      })();
    }, [db])
  );

  const states = useMemo(() => computeRecovery(sets, now), [sets, now]);
  const fresh = states.filter((s) => s.status === 'fresh');
  const recovering = states.filter((s) => s.status === 'recovering');
  const fatigued = states.filter((s) => s.status === 'fatigued');
  const allFresh = fresh.length === states.length;

  return (
    <Screen shield>
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <ScreenTitle title="Recovery" />
        <View style={styles.body}>
          <Card style={{ alignItems: 'center', gap: space.md }}>
            <BodyMap states={states} width={300} />
            <Row gap={space.lg}>
              <Key color={fatigueColor(0)} label="Fresh" />
              <Key color={fatigueColor(1.1)} label="Recovering" />
              <Key color={fatigueColor(2.4)} label="Fatigued" />
            </Row>
            <Small style={{ alignSelf: 'stretch' }}>
              {sets.length === 0
                ? 'Nothing logged in the last two weeks, so every muscle shows as fresh. Log a few sets and the map shows what you have worked and when it will be ready again.'
                : 'Each set you log tires the muscles that exercise works. Small muscles are back in about a day; legs and back take nearly two.'}
            </Small>
          </Card>

          <Platform>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <H2 style={{ flex: 1 }}>Ready to train</H2>
              <Label>
                {fresh.length} of {states.length} muscles
              </Label>
            </Row>
            <Body>
              {allFresh ? 'Everything has recovered. Any focus works today.' : fresh.map((s) => s.name).join(', ') || 'Nothing is fully fresh right now. A light session or a rest day is the better choice.'}
            </Body>
            <Button title="Build a workout" arrow onPress={() => router.push('/workout/plan')} />
          </Platform>

          {recovering.length > 0 ? (
            <View style={{ gap: space.sm }}>
              <H3>Recovering</H3>
              {recovering.map((s) => (
                <MuscleRow key={s.id} name={s.name} color={fatigueColor(s.fatigue)} right={`Ready in ${hours(s.readyInHours)}`} sub={s.lastTrained ? `Trained ${relativeDays(s.lastTrained, now)}` : ''} />
              ))}
            </View>
          ) : null}
          {fatigued.length > 0 ? (
            <View style={{ gap: space.sm }}>
              <H3>Let these rest</H3>
              {fatigued.map((s) => (
                <MuscleRow key={s.id} name={s.name} color={fatigueColor(s.fatigue)} right={`Ready in ${hours(s.readyInHours)}`} sub={s.lastTrained ? `Trained ${relativeDays(s.lastTrained, now)}` : ''} />
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

/** One entry of the map's colour key. */
function Key({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Small style={{ color: colors.text }}>{label}</Small>
    </Row>
  );
}

function MuscleRow({ name, color, right, sub }: { name: string; color: string; right: string; sub: string }) {
  return (
    <View style={styles.row}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <H3>{name}</H3>
        {sub ? <Small>{sub}</Small> : null}
      </View>
      <Label style={{ color: colors.text }}>{right}</Label>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md, minHeight: 56 },
  swatch: { width: 12, height: 12 },
});
