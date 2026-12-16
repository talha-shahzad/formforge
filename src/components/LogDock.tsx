import React, { useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform as Device, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clock } from '@/lib/rest-timer';
import { board, colors, space, touch, type } from '@/theme';
import { useRestClock } from './RestTimer';
import { LinkText, Platform, Row } from './ui';

/** Height of the bar above the phone's own navigation area. Pages leave this much room under their content. */
export const DOCK_HEIGHT = 76;

/**
 * The set logger's way in, docked to the foot of an exercise page: a strip of birch that always
 * shows what to do next (the next set, the first try at a weight, or the rest counting down), with
 * the button that opens the logger. It stays put while the page scrolls.
 */
export function LogBar({ label, value, action, onPress }: { label: string; value: string; action: string; onPress: () => void }) {
  const insets = useSafeAreaInsets();
  const { rest, left, over } = useRestClock();
  const resting = !!rest && !over;
  // While resting, the clock leads and the next set follows it.
  const shownLabel = resting ? `Rest · then ${label}` : over ? `Rest over · ${label}` : label;
  // Capitals like every heading in the app, except "kg", which stays as it is written everywhere else.
  const shownValue = (resting ? `${clock(left)} · ${value}` : value).toUpperCase().replace(/(\d) KG\b/g, '$1 kg');
  const done = resting ? Math.min(1, Math.max(0, 1 - left / rest.total)) : 0;
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {/* The front edge of the board, and while resting, how much of the rest has passed. */}
      <View style={styles.edge}>{resting ? <View style={[styles.edgeFill, { width: `${Math.round(done * 100)}%` }]} /> : null}</View>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${shownLabel}, ${shownValue}. ${action}`}
        android_ripple={{ color: 'rgba(23,25,27,0.12)' }}
        style={({ pressed }) => [styles.barIn, pressed && { opacity: 0.85 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label} numberOfLines={1}>
            {shownLabel}
          </Text>
          <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {shownValue}
          </Text>
        </View>
        <View style={styles.action}>
          <Text style={styles.actionText} numberOfLines={1}>
            {action}
          </Text>
          <Ionicons name="chevron-up" size={20} color={colors.accent} />
        </View>
      </Pressable>
    </View>
  );
}

/**
 * The logger itself, risen from the bar as a sheet of birch over the page. `children` is given the
 * way to close it, so a logged set can put the sheet away and leave the bar counting the rest.
 */
export function LogSheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: (dismiss: () => void) => React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [shown] = useState(() => new Animated.Value(0));

  const open = () => Animated.timing(shown, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  const dismiss = () =>
    Animated.timing(shown, { toValue: 0, duration: 160, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => onClose());

  return (
    <Modal visible={visible} transparent animationType="none" onShow={open} onRequestClose={dismiss} statusBarTranslucent navigationBarTranslucent>
      {/* With the keyboard up the sheet shrinks and scrolls; it never slides under the status bar. */}
      <KeyboardAvoidingView behavior={Device.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top + space.sm }}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: shown }]}>
          <Pressable style={{ flex: 1 }} onPress={dismiss} accessibilityRole="button" accessibilityLabel="Close the logger" />
        </Animated.View>
        <Animated.View style={[styles.panel, { maxHeight: height * 0.9 - insets.top, paddingBottom: insets.bottom, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [height * 0.6, 0] }) }] }]}>
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
            <Platform style={styles.platform}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.label} numberOfLines={1}>
                  {title}
                </Text>
                <LinkText title="Close" onPress={dismiss} />
              </Row>
              {children(dismiss)}
            </Platform>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.platform, borderTopLeftRadius: board.top, borderTopRightRadius: board.top, overflow: 'hidden' },
  edge: { height: 4, backgroundColor: colors.platformPly[0] },
  edgeFill: { height: '100%', backgroundColor: colors.onPlatform },
  barIn: { height: DOCK_HEIGHT - 4, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.lg, paddingRight: space.md },
  label: { ...type.label, color: colors.onPlatformMuted, flexShrink: 1 },
  // "kg" stays lower case, as everywhere else in the app.
  value: { ...type.num, textTransform: 'none', color: colors.onPlatform },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, height: touch, paddingHorizontal: space.lg, backgroundColor: colors.onPlatform, borderRadius: 4 },
  actionText: { ...type.button, fontSize: 18, lineHeight: 21, color: colors.accent },
  backdrop: { backgroundColor: 'rgba(10,11,12,0.6)' },
  panel: { flexShrink: 1, backgroundColor: colors.platform, borderTopLeftRadius: board.top, borderTopRightRadius: board.top, overflow: 'hidden' },
  platform: { borderRadius: 0 },
});
