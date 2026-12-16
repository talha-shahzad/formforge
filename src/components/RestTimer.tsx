import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { adjustRest, canAlert, clock, refreshAlert, restLeft, stopRest, useRest, type Rest } from '@/lib/rest-timer';
import { colors, radius, space } from '@/theme';
import { Button, Divider, H3, Label, LinkText, Num, Row, Small } from './ui';

/** A finished rest clears itself after this long, so yesterday's "rest over" is not still there. */
const STALE_MS = 3 * 60 * 1000;

/** The rest whose end the phone last buzzed for: several clocks can be on screen, and only one should buzz. */
let buzzedFor = 0;

/**
 * The running rest with its seconds left, ticking while a rest runs. Clears a long-finished rest,
 * and buzzes once when the rest runs out, however many clocks are showing it.
 */
export function useRestClock(): { rest: Rest | null; left: number; over: boolean } {
  const rest = useRest();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!rest) return;
    const id = setInterval(() => {
      const t = Date.now();
      if (t - rest.endsAt > STALE_MS) stopRest();
      else setNow(t);
    }, 250);
    return () => clearInterval(id);
  }, [rest]);

  // The clock only ticks while a rest runs, so for a moment after one starts `now` is old: never show more than the full rest.
  const left = rest ? Math.min(rest.total, restLeft(rest, now)) : 0;
  const over = !!rest && left === 0;

  useEffect(() => {
    if (!rest || !over || buzzedFor === rest.endsAt) return;
    buzzedFor = rest.endsAt;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [rest, over]);

  return { rest, left, over };
}

/**
 * The rest between sets, counting down on the platform under the set logger. Draws nothing when no
 * rest is running. Its numbers are ink on birch.
 */
export function RestTimer() {
  const db = useSQLiteContext();
  const { rest, left, over } = useRestClock();
  // null until the phone has been asked whether it lets the app notify.
  const [alerts, setAlerts] = useState<boolean | null>(null);

  useEffect(() => {
    if (!rest) return;
    let alive = true;
    canAlert().then((ok) => {
      if (alive) setAlerts(ok);
    });
    return () => {
      alive = false;
    };
  }, [rest]);

  if (!rest) return null;

  if (over) {
    return (
      <View>
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <H3>Rest over</H3>
            <Small>Start your next set of {rest.label} when you are ready.</Small>
          </View>
          <LinkText title="Dismiss" onPress={stopRest} />
        </Row>
      </View>
    );
  }

  const done = Math.min(1, Math.max(0, 1 - left / rest.total));
  return (
    <View accessibilityRole="timer" accessibilityLabel={`Rest, ${left} seconds left`}>
      <Divider />
      <View style={{ gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Label>Rest</Label>
            <Num style={styles.clock}>{clock(left)}</Num>
          </View>
          <Small style={{ flex: 1, textAlign: 'right' }} numberOfLines={2}>
            Then your next set of {rest.label}
          </Small>
        </Row>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(done * 100)}%` }]} />
        </View>
        <Row>
          <Button title="−15 s" small variant="secondary" onPress={() => adjustRest(db, -15)} style={{ flex: 1 }} />
          <Button title="+15 s" small variant="secondary" onPress={() => adjustRest(db, 15)} style={{ flex: 1 }} />
          <Button title="Skip" small variant="secondary" onPress={stopRest} style={{ flex: 1 }} />
        </Row>
        {alerts === false ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>With the phone locked, the end of the rest passes silently.</Small>
            <LinkText
              title="Notify me"
              onPress={async () => {
                const ok = await canAlert(true);
                setAlerts(ok);
                if (ok) refreshAlert();
              }}
            />
          </Row>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Sized up from the shared number style; the colour is left to Num, which prints ink on the platform.
  clock: { fontSize: 44, lineHeight: 46 },
  track: { height: 10, borderWidth: 2, borderColor: colors.onPlatform, borderRadius: radius.sm, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.onPlatform },
});
