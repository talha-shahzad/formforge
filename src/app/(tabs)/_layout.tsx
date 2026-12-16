import React from 'react';
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ColorValue } from 'react-native';
import { colors, fonts } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Outlined at rest, filled when its tab is open: the tab bar states its place twice, by shape and by colour. */
const icon =
  (rest: IconName, open: IconName): ((p: { color: ColorValue; size: number; focused: boolean }) => React.ReactNode) =>
  ({ color, size, focused }) => <Ionicons name={focused ? open : rest} size={size} color={typeof color === 'string' ? color : colors.faint} />;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        // Each tab draws its own large title, so the navigation header is off here.
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.pit, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontFamily: fonts.display, fontSize: 13, letterSpacing: 0.7, textTransform: 'uppercase' },
        // Five labels share the width of the screen, so they keep their size when the phone's text is enlarged; everything else grows.
        tabBarAllowFontScaling: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Library', tabBarIcon: icon('barbell-outline', 'barbell') }} />
      <Tabs.Screen name="workout" options={{ title: 'Workout', tabBarIcon: icon('flash-outline', 'flash') }} />
      <Tabs.Screen name="scan" options={{ title: 'Scan', tabBarIcon: icon('scan-outline', 'scan') }} />
      <Tabs.Screen name="recovery" options={{ title: 'Recovery', tabBarIcon: icon('body-outline', 'body') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('time-outline', 'time') }} />
    </Tabs>
  );
}
