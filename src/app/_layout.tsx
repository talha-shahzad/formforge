import React, { Suspense, useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { DB_NAME, migrate } from '@/lib/db';
import { ClipProvider } from '@/lib/clip/ClipProvider';
import { bootReminders } from '@/lib/reminders';
import { colors, fonts } from '@/theme';

function Loading() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.accent} />
    </View>
  );
}

export default function RootLayout() {
  // Two small files bundled with the app. If they fail to load the app still opens, in the phone's own typeface.
  const [fontsLoaded, fontError] = useFonts({
    [fonts.display]: require('../../assets/fonts/BarlowCondensed-SemiBold.ttf'),
    [fonts.displayBold]: require('../../assets/fonts/BarlowCondensed-Bold.ttf'),
  });
  if (!fontsLoaded && !fontError) return <Loading />;

  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName={DB_NAME} onInit={migrate} useSuspense>
        <ClipProvider>
          <ReminderBoot />
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.bg },
              headerTintColor: colors.text,
              headerTitleStyle: { fontFamily: fonts.displayBold, fontSize: 24 },
              headerShadowVisible: false,
              headerBackButtonDisplayMode: 'minimal',
              contentStyle: { backgroundColor: colors.bg },
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="machine/[id]" options={{ title: 'MACHINE' }} />
            <Stack.Screen name="scan/gym" options={{ title: 'SCAN YOUR GYM' }} />
            <Stack.Screen name="group/[id]" options={{ title: 'EXERCISES' }} />
            <Stack.Screen name="workout/plan" options={{ title: 'BUILD A WORKOUT' }} />
            <Stack.Screen name="history/[id]" options={{ title: 'SESSION' }} />
            <Stack.Screen name="reminder" options={{ title: 'GYM REMINDER' }} />
            <Stack.Screen name="setup" options={{ title: 'ABOUT YOU' }} />
            <Stack.Screen name="start" options={{ title: 'YOUR START' }} />
            <Stack.Screen name="gentle/index" options={{ title: 'GENTLE EXERCISES' }} />
            <Stack.Screen name="gentle/[kind]" options={{ title: 'GENTLE' }} />
            <Stack.Screen name="day/[date]" options={{ title: 'DAY' }} />
            <Stack.Screen name="programme" options={{ title: 'PROGRAMMES' }} />
            <Stack.Screen name="words" options={{ title: 'GYM WORDS' }} />
          </Stack>
        </ClipProvider>
      </SQLiteProvider>
    </Suspense>
  );
}

/** Re-arms the gym reminder when the app opens, and sends a tap on it to the Workout tab. Draws nothing. */
function ReminderBoot() {
  const db = useSQLiteContext();
  useEffect(() => {
    bootReminders(db, () => router.navigate('/(tabs)/workout'));
  }, [db]);
  return null;
}
