import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DAY_SHORT, parseKey, weekLabel, weekOf, type DayPlan } from '@/lib/week';
import { colors, radius, space, type } from '@/theme';
import { H3, Label, Row, Small } from './ui';

/**
 * One week as seven days you can press. Each day shows whether something is planned and whether
 * anything was logged; today is outlined in yellow. The arrows move a week back or forward.
 */
export function WeekStrip({
  monday,
  today,
  plans,
  done,
  onOpen,
  onShift,
}: {
  monday: string;
  today: string;
  /** Planned days, by date. */
  plans: Record<string, DayPlan>;
  /** Sets logged per date. */
  done: Record<string, number>;
  onOpen: (date: string) => void;
  onShift: (weeks: -1 | 1) => void;
}) {
  const days = weekOf(monday);
  const thisWeek = days.includes(today);
  const planned = days.filter((d) => plans[d]).length;
  return (
    <View style={{ gap: space.sm }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <H3>{thisWeek ? 'This week' : `Week of ${weekLabel(monday)}`}</H3>
          <Small>{planned === 0 ? 'Nothing planned yet. Press a day to plan it.' : `${planned} day${planned === 1 ? '' : 's'} planned. Press a day to see or change it.`}</Small>
        </View>
        <Row gap={space.xs}>
          <Arrow name="chevron-back" label="Earlier week" onPress={() => onShift(-1)} />
          <Arrow name="chevron-forward" label="Later week" onPress={() => onShift(1)} />
        </Row>
      </Row>
      <View style={styles.days}>
        {days.map((date, i) => {
          const plan = plans[date];
          const sets = done[date] ?? 0;
          const isToday = date === today;
          const state = sets > 0 ? `${sets} sets logged` : plan ? `planned: ${plan.title}` : 'nothing planned';
          return (
            <Pressable
              key={date}
              onPress={() => onOpen(date)}
              accessibilityRole="button"
              accessibilityLabel={`${DAY_SHORT[i]} ${parseKey(date).getDate()}${isToday ? ', today' : ''}, ${state}`}
              android_ripple={{ color: 'rgba(242,239,232,0.10)' }}
              style={({ pressed }) => [styles.day, isToday && styles.today, pressed && { opacity: 0.8 }]}>
              <Label style={[styles.name, isToday && { color: colors.accent }]} maxFontSizeMultiplier={1.2}>
                {DAY_SHORT[i]}
              </Label>
              <Text style={styles.date} maxFontSizeMultiplier={1.2}>
                {parseKey(date).getDate()}
              </Text>
              <View style={styles.mark}>
                {sets > 0 ? <Ionicons name="checkmark-sharp" size={18} color={colors.good} /> : plan ? <View style={styles.planned} /> : <View style={styles.empty} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Row gap={space.lg}>
        <Legend>
          <View style={styles.planned} />
          <Small>Planned</Small>
        </Legend>
        <Legend>
          <Ionicons name="checkmark-sharp" size={16} color={colors.good} />
          <Small>Trained</Small>
        </Legend>
      </Row>
    </View>
  );
}

function Arrow({ name, label, onPress }: { name: 'chevron-back' | 'chevron-forward'; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.arrow, pressed && { opacity: 0.6 }]}>
      <Ionicons name={name} size={22} color={colors.text} />
    </Pressable>
  );
}

const Legend = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{children}</View>;

const styles = StyleSheet.create({
  days: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: space.sm, minHeight: 84, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border },
  today: { borderColor: colors.accent },
  name: { fontSize: 13, lineHeight: 15, letterSpacing: 0.6 },
  date: { ...type.num, fontSize: 22, lineHeight: 24, color: colors.text },
  mark: { height: 20, alignItems: 'center', justifyContent: 'center' },
  planned: { width: 10, height: 10, backgroundColor: colors.text },
  empty: { width: 10, height: 2, backgroundColor: colors.line },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line },
});
