import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';

import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';
import { FONT_MAP } from '../src/theme/fonts';
import { useSettings } from '../src/store/settings';
import { getUserDb } from '../src/db/userDb';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Shell() {
  const { c, isDark } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const onboarded = useSettings((s) => s.onboarded);
  const [userDbReady, setUserDbReady] = useState(false);

  // FONT_MAP is empty until the licensed mushaf face is added — see
  // src/theme/fonts.ts. useFonts resolves immediately when given no fonts.
  const [fontsLoaded] = useFonts(FONT_MAP);

  useEffect(() => {
    getUserDb()
      .then(() => setUserDbReady(true))
      .catch(() => setUserDbReady(true));
  }, []);

  const ready = fontsLoaded && userDbReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Send first-run users to onboarding, and never let them land back on it.
  useEffect(() => {
    if (!ready) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboarded && !inOnboarding) router.replace('/onboarding');
    if (onboarded && inOnboarding) router.replace('/');
  }, [ready, onboarded, segments, router]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="surah/[id]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SQLiteProvider
          databaseName="quran.db"
          assetSource={{ assetId: require('../assets/db/quran.db') }}
          options={{ useNewConnection: false }}
        >
          <ThemeProvider>
            <Shell />
          </ThemeProvider>
        </SQLiteProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
