import React, { createContext, useContext } from 'react';
import { ActivityIndicator, Modal, Platform as Device, Pressable, StyleSheet, Text, TextInput, TextProps, View, ViewProps, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { board, colors, radius, space, touch, type } from '@/theme';

/** True inside a Platform, where text is ink on birch instead of paint on rubber. */
const OnPlatform = createContext(false);
const useOnPlatform = () => useContext(OnPlatform);

const RIPPLE_LIGHT = { color: 'rgba(242,239,232,0.14)' };
const RIPPLE_DARK = { color: 'rgba(23,25,27,0.16)' };

/**
 * The ground every screen stands on. `shield` is for screens with no header of their own (the tabs):
 * it keeps a strip of ground under the status bar, so content scrolled up never shows behind the clock.
 */
export function Screen({ children, style, shield, ...rest }: ViewProps & { shield?: boolean }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.screen, style]} {...rest}>
      {children}
      {shield ? <View pointerEvents="none" style={[styles.shield, { height: top }]} /> : null}
    </View>
  );
}

/** The large name at the top of a tab, clear of the status bar, with an optional note or action beside it. */
export function ScreenTitle({ title, right, style }: { title: string; right?: React.ReactNode; style?: ViewStyle }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.title, { paddingTop: top + space.md }, style]}>
      <Text style={type.title} accessibilityRole="header">
        {title}
      </Text>
      {right}
    </View>
  );
}

/**
 * A full-height sheet over the screen, for pickers. On Android it draws behind the status and
 * navigation bars so the screen beneath never shows through, and pads its content clear of them.
 */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const android = Device.OS === 'android';
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.sheet, { paddingTop: android ? insets.top + space.md : space.lg, paddingBottom: insets.bottom }]}>{children}</View>
    </Modal>
  );
}

/** A mat on the rubber: groups related content. */
export function Card({ children, style, ...rest }: ViewProps) {
  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

/**
 * The lifting platform: the one light surface on a screen, holding that screen's main action and
 * the numbers that go with it. Use it once per screen at most. Text and buttons inside switch to
 * ink on birch by themselves.
 */
export function Platform({ children, style, contentStyle }: { children: React.ReactNode; style?: ViewStyle; contentStyle?: ViewStyle }) {
  return (
    <OnPlatform.Provider value>
      <View style={[styles.platform, style]}>
        <View style={[styles.platformIn, contentStyle]}>{children}</View>
        {colors.platformPly.map((ply) => (
          <View key={ply} style={{ height: board.ply, backgroundColor: ply }} />
        ))}
      </View>
    </OnPlatform.Provider>
  );
}

function useInk(muted?: boolean) {
  const on = useOnPlatform();
  if (!on) return null;
  return { color: muted ? colors.onPlatformMuted : colors.onPlatform };
}

export function H1(props: TextProps) {
  return <Text accessibilityRole="header" {...props} style={[type.h1, useInk(), props.style]} />;
}
/** A section's heading. On the platform it is set larger: the board's title is the screen's main lettering after the page title. */
export function H2(props: TextProps) {
  const on = useOnPlatform();
  return <Text accessibilityRole="header" {...props} style={[type.h2, on && type.board, useInk(), props.style]} />;
}
export function H3(props: TextProps) {
  return <Text accessibilityRole="header" {...props} style={[type.h3, useInk(), props.style]} />;
}
export function Body(props: TextProps) {
  return <Text {...props} style={[type.body, useInk(), props.style]} />;
}
export function Small(props: TextProps) {
  return <Text {...props} style={[type.small, useInk(true), props.style]} />;
}
export function Label(props: TextProps) {
  return <Text {...props} style={[type.label, useInk(true), props.style]} />;
}
/** A weight, count or time, in fixed-width figures. */
export function Num(props: TextProps) {
  return <Text {...props} style={[type.num, useInk(), props.style]} />;
}

type ButtonProps = {
  title: string;
  onPress?: () => void;
  /** primary: the screen's main action. secondary and ghost: outlined. danger: destructive. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  icon?: React.ReactNode;
  small?: boolean;
  /** Ends the button with an arrow: for an action that takes you somewhere. */
  arrow?: boolean;
  /** A second, smaller line under the title: what the action applies to, such as an exercise name. */
  detail?: string;
};

export function Button({ title, onPress, variant = 'primary', disabled, loading, style, icon, small, arrow, detail }: ButtonProps) {
  const on = useOnPlatform();
  const primary = variant === 'primary';
  const danger = variant === 'danger';
  // On rubber the main action is a yellow block; on the platform it is a dark block with yellow lettering.
  const bg = primary ? (on ? colors.onPlatform : colors.accent) : 'transparent';
  const fg = primary ? (on ? colors.accent : colors.accentText) : danger ? (on ? colors.onPlatformDanger : colors.danger) : on ? colors.onPlatform : colors.text;
  const outline = primary ? bg : danger ? fg : on ? colors.onPlatform : variant === 'ghost' ? colors.border : colors.line;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      android_ripple={primary && !on ? RIPPLE_DARK : RIPPLE_LIGHT}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        !!detail && styles.btnTall,
        { backgroundColor: bg, borderColor: outline, opacity: disabled ? 0.4 : pressed ? 0.78 : 1 },
        arrow && { justifyContent: 'space-between' },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} style={{ flex: 1 }} />
      ) : (
        <>
          <View style={styles.btnLabel}>
            {icon}
            <View style={{ flexShrink: 1 }}>
              <Text style={[type.button, small && { fontSize: 15, lineHeight: 17, letterSpacing: 0.9 }, { color: fg }]} numberOfLines={1}>
                {title}
              </Text>
              {detail ? (
                <Text style={[type.label, { color: fg }]} numberOfLines={1}>
                  {detail}
                </Text>
              ) : null}
            </View>
          </View>
          {arrow ? <Ionicons name="arrow-forward" size={22} color={fg} /> : null}
        </>
      )}
    </Pressable>
  );
}

/** A filter or a choice among several. Filled yellow when selected. */
export function Chip({
  label,
  active,
  onPress,
  tone,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  tone?: 'accent' | 'warn' | 'danger' | 'good' | 'blue';
}) {
  const fill = tone === 'warn' ? colors.warn : tone === 'danger' ? colors.danger : tone === 'good' ? colors.good : tone === 'blue' ? colors.blue : colors.accent;
  // The chip is drawn 38 high inside a 48-high slot. Android does not pass touches outside a parent's
  // bounds, so the slot is what makes the whole 48 a target.
  return (
    <View style={styles.slot}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: !!active }}
        android_ripple={active ? RIPPLE_DARK : RIPPLE_LIGHT}
        hitSlop={{ top: 5, bottom: 5 }}
        style={({ pressed }) => [styles.chip, active && { backgroundColor: fill, borderColor: fill }, pressed && { opacity: 0.75 }]}>
        <Text style={[type.label, { color: active ? colors.accentText : colors.text }]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

/** A switch between views of the same screen: joined cells, the current one filled yellow. */
export function Segments<T extends string>({ options, value, onChange, style }: { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void; style?: ViewStyle }) {
  return (
    <View style={[styles.segments, style]} accessibilityRole="tablist">
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            android_ripple={on ? RIPPLE_DARK : RIPPLE_LIGHT}
            style={[styles.segment, i > 0 && { borderLeftWidth: 1.5, borderColor: colors.line }, on && { backgroundColor: colors.accent }]}>
            <Text style={[type.label, { color: on ? colors.accentText : colors.text }]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Chips that wrap onto more rows. Each chip stands in a 48-high slot, which already leaves 10
 * between rows, so the rows themselves add none.
 */
export function ChipRow({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.chipRow, style]}>{children}</View>;
}

/** A small tag that states a fact about what it sits beside. Not pressable. */
export function Pill({ text, tone = 'accent' }: { text: string; tone?: 'accent' | 'warn' | 'danger' | 'good' | 'blue' | 'muted' }) {
  const on = useOnPlatform();
  // A flat patch with no outline, and never yellow: here an outline or yellow means "press me".
  const paint = tone === 'warn' ? colors.warn : tone === 'danger' ? colors.danger : tone === 'good' ? colors.good : tone === 'blue' ? colors.blue : tone === 'muted' ? colors.muted : colors.text;
  return (
    <View style={[styles.pill, { backgroundColor: on ? colors.platformShade : colors.surface2 }]}>
      <Text style={[styles.pillText, { color: on ? colors.onPlatform : paint }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

/** A text action inside a card or beside a heading. */
export function LinkText({ title, onPress, tone = 'accent' }: { title: string; onPress: () => void; tone?: 'accent' | 'danger' }) {
  const on = useOnPlatform();
  const c = tone === 'danger' ? (on ? colors.onPlatformDanger : colors.danger) : on ? colors.onPlatform : colors.accent;
  return (
    <Pressable onPress={onPress} hitSlop={{ left: 8, right: 8 }} accessibilityRole="button" style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Text style={[type.label, { color: c }, on && { textDecorationLine: 'underline' }]}>{title}</Text>
    </Pressable>
  );
}

/**
 * Numbers in ruled cells of fixed proportion, so a column never shifts when its value changes.
 * `flex` sets each column's share of the width; it defaults to equal shares.
 */
export function Cells({ items, flex, style }: { items: { label: string; value: string }[]; flex?: number[]; style?: ViewStyle }) {
  const on = useOnPlatform();
  const rule = on ? colors.onPlatform : colors.border;
  const weight = on ? 2 : 1;
  return (
    <View style={[{ flexDirection: 'row', borderTopWidth: weight, borderBottomWidth: weight, borderColor: rule }, style]}>
      {items.map((it, i) => (
        <View key={it.label} style={[{ flex: flex?.[i] ?? 1, paddingVertical: 7 }, i > 0 && { borderLeftWidth: weight, borderColor: rule, paddingLeft: space.md }]}>
          <Label numberOfLines={1}>{it.label}</Label>
          <Num numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {it.value}
          </Num>
        </View>
      ))}
    </View>
  );
}

export function SearchField({ value, onChangeText, placeholder, autoFocus }: { value: string; onChangeText: (t: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.faint} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        autoCorrect={false}
        autoFocus={autoFocus}
        returnKeyType="search"
        accessibilityLabel={placeholder}
        style={styles.searchInput}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={20} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({ children, style, gap = space.sm }: { children: React.ReactNode; style?: ViewStyle; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Divider() {
  const on = useOnPlatform();
  return <View style={{ height: on ? 2 : 1, backgroundColor: on ? colors.onPlatform : colors.border, marginVertical: space.md }} />;
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={{ padding: space.xl, alignItems: 'center', gap: 6 }}>
      <H3 style={{ textAlign: 'center' }}>{title}</H3>
      {hint ? <Small style={{ textAlign: 'center' }}>{hint}</Small> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  shield: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.bg },
  title: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.sm },
  sheet: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.lg, gap: space.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.lg },
  platform: { backgroundColor: colors.platform, borderTopLeftRadius: board.top, borderTopRightRadius: board.top, borderBottomLeftRadius: board.bottom, borderBottomRightRadius: board.bottom, overflow: 'hidden' },
  platformIn: { padding: space.lg, gap: space.md },
  btn: {
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    overflow: 'hidden',
  },
  // Small means quieter lettering and tighter sides, not a smaller target.
  btnSmall: { minHeight: touch, paddingHorizontal: space.md },
  btnTall: { minHeight: 64, paddingVertical: space.sm },
  btnLabel: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 },
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  segments: { flexDirection: 'row', height: touch, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, overflow: 'hidden' },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  pill: { paddingVertical: 3, paddingHorizontal: 7, borderRadius: radius.sm },
  slot: { minHeight: touch, justifyContent: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm, rowGap: 0 },
  link: { minHeight: touch, justifyContent: 'center' },
  pillText: { ...type.label, fontSize: 13, lineHeight: 15, letterSpacing: 0.7 },
  search: {
    height: touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 0 },
});
