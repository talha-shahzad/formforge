import React, { useCallback, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Stepper } from '@/components/SetLogger';
import { Body, Button, Card, Chip, ChipRow, H2, H3, Label, LinkText, Platform, Row, Screen, Small } from '@/components/ui';
import { DEFAULT_REMINDER, EVERY_DAY, loadReminder, reminderSummary, reminderTime, saveReminder, WEEK, type Applied, type Reminder } from '@/lib/reminders';
import { colors, radius, space } from '@/theme';

/**
 * The gym reminder: pick a time and the days, and the phone notifies you then. The time and its
 * one action sit on the platform; the days are a choice made on the floor beneath it.
 */
export default function ReminderScreen() {
  const db = useSQLiteContext();
  // What is stored and scheduled now, and the edit in progress.
  const [saved, setSaved] = useState<Reminder>(DEFAULT_REMINDER);
  const [draft, setDraft] = useState<Reminder>(DEFAULT_REMINDER);
  const [busy, setBusy] = useState(false);
  // Why the last attempt to turn it on did not take, if it did not.
  const [problem, setProblem] = useState<Extract<Applied, 'denied' | 'failed'> | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadReminder(db).then((r) => {
        if (!alive) return;
        setSaved(r);
        setDraft(r);
      });
      return () => {
        alive = false;
      };
    }, [db])
  );

  const store = async (next: Reminder) => {
    setBusy(true);
    const applied = await saveReminder(db, next);
    const now = { ...next, enabled: applied === 'scheduled' };
    setSaved(now);
    setDraft(now);
    setProblem(applied === 'denied' || applied === 'failed' ? applied : null);
    setBusy(false);
  };

  const toggleDay = (day: number) => setDraft((d) => ({ ...d, days: d.days.includes(day) ? d.days.filter((x) => x !== day) : [...d.days, day] }));

  const noDays = draft.days.length === 0;
  const changed = draft.hour !== saved.hour || draft.minute !== saved.minute || draft.days.length !== saved.days.length || draft.days.some((d) => !saved.days.includes(d));

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Platform>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <H2 style={{ flex: 1 }}>{saved.enabled ? 'Reminder is on' : 'Reminder is off'}</H2>
            {saved.enabled ? <Label>{reminderTime(saved)}</Label> : null}
          </Row>
          <Body>{saved.enabled ? `${reminderSummary(saved)}. Change the time or the days and save.` : 'Set the time you want to be told to go to the gym.'}</Body>
          <Row gap={space.md}>
            <Stepper label="Hour" value={draft.hour} step={1} min={0} max={23} wrap pad onChange={(hour) => setDraft((d) => ({ ...d, hour }))} />
            <Stepper label="Minute" value={draft.minute} step={5} min={0} max={55} wrap pad onChange={(minute) => setDraft((d) => ({ ...d, minute }))} />
          </Row>
          <Small>
            That is {reminderTime(draft)}, {noDays ? 'on no days yet' : draft.days.length === 7 ? 'every day' : `${draft.days.length} day${draft.days.length === 1 ? '' : 's'} a week`}.
          </Small>
          {saved.enabled ? (
            <>
              <Button title="Save changes" onPress={() => store({ ...draft, enabled: true })} loading={busy} disabled={!changed || noDays} />
              <Button title="Turn reminder off" variant="secondary" onPress={() => store({ ...draft, enabled: false })} disabled={busy} />
            </>
          ) : (
            <Button title="Turn reminder on" onPress={() => store({ ...draft, enabled: true })} loading={busy} disabled={noDays} />
          )}
        </Platform>

        {problem === 'denied' ? (
          <View style={styles.warnBox}>
            <Small style={{ color: colors.text }}>This phone is not letting FormForge send notifications, so the reminder stays off. Allow notifications for the app in the phone's settings, then turn the reminder on again.</Small>
            <LinkText title="Open phone settings" onPress={() => Linking.openSettings()} />
          </View>
        ) : problem === 'failed' ? (
          <View style={styles.warnBox}>
            <Small style={{ color: colors.text }}>The reminder could not be set, so it stays off. Nothing was changed. Try again; if it keeps failing, restart the app.</Small>
          </View>
        ) : null}

        <View style={{ gap: space.sm }}>
          <H3>Days</H3>
          <ChipRow>
            {WEEK.map((w) => (
              <Chip key={w.day} label={w.short} active={draft.days.includes(w.day)} onPress={() => toggleDay(w.day)} />
            ))}
          </ChipRow>
          <Row style={{ justifyContent: 'space-between' }}>
            <Small style={{ flex: 1 }}>{noDays ? 'Pick at least one day.' : 'Leave rest days off and they stay quiet.'}</Small>
            {draft.days.length < 7 ? <LinkText title="Every day" onPress={() => setDraft((d) => ({ ...d, days: EVERY_DAY }))} /> : null}
          </Row>
        </View>

        <Card style={{ gap: space.sm }}>
          <Small>The reminder is set on this phone. It needs no account and no connection, and it fires while the app is closed.</Small>
          <Small>To save battery, a phone may show it a few minutes after the time you set.</Small>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.xl, paddingBottom: 48 },
  warnBox: { padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.warn, backgroundColor: colors.warnTint },
});
