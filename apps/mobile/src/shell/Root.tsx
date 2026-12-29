import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
// One import per weight, so only the fonts the app uses are bundled (not all 18 Inter files).
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { ArchivoBlack_400Regular } from "@expo-google-fonts/archivo-black/400Regular";
import { config } from "@grumani/config";
import {
  crashLoopDetected,
  resetCrashHistory,
  shouldRetryNow,
  startupPhase,
  systemClock,
} from "@grumani/core";
import { colour, space } from "@grumani/ui";
import { ServicesProvider, type Services } from "../shared/services";
import { SAVED_SCREEN_PREFIX } from "../shared/useScreenData";
import { TabShell } from "./TabShell";
import { installCrashRecorder } from "./crashRecorder";
import { AppFlow } from "./AppFlow";
import { trackOpen, withTracking } from "./tracking";
import { ageSignals } from "./vendors/ageRange";
import { api, device, identity } from "./vendors/supabase";
import { createAnalyticsAdapter } from "./vendors/posthog";
import { createPurchases } from "./vendors/revenuecat";
import { createCrashAdapter } from "./vendors/sentry";
import { crashHistoryStorage, sqliteStore } from "./vendors/sqliteStore";

// ARCHITECTURE-RULES 9.5: the native splash (white, GRUMANI logo) stays until the first screen is ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

function createServices(): Services {
  // M6b: the events list is wired in here, once, around the real services (shell/tracking.ts).
  return withTracking({
    analytics: createAnalyticsAdapter(),
    crash: createCrashAdapter(),
    store: sqliteStore,
    api,
    identity,
    ageSignals,
    device,
    purchases: createPurchases(),
  });
}

/** ARCHITECTURE-RULES 9.6: three crashes in five minutes clears the saved screen data (never sign-in or account). */
async function clearSavedScreensAfterCrashLoop() {
  const history = crashHistoryStorage.read();
  if (!crashLoopDetected(history, systemClock.now().getTime())) return;
  const keys = await sqliteStore.keys(SAVED_SCREEN_PREFIX);
  await Promise.all(keys.map((key) => sqliteStore.removeItem(key)));
  crashHistoryStorage.write(resetCrashHistory());
}

export function Root() {
  const services = useMemo(createServices, []);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    ArchivoBlack_400Regular,
  });
  const [guardDone, setGuardDone] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [sinceRetryMs, setSinceRetryMs] = useState(0);

  useEffect(() => {
    trackOpen(services.analytics);
  }, [services]);

  useEffect(() => {
    installCrashRecorder();
    clearSavedScreensAfterCrashLoop()
      .catch(() => {})
      .finally(() => setGuardDone(true));
  }, []);

  const ready = guardDone && (fontsLoaded || fontError != null);

  // 9.5: after 8 seconds without being ready, show the last known Home with the "taking a break" card, retry every 30 seconds.
  useEffect(() => {
    if (ready) return;
    const timer = setInterval(() => {
      setElapsedMs((ms) => ms + 1000);
      setSinceRetryMs((ms) => (shouldRetryNow(ms + 1000) ? 0 : ms + 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [ready]);

  const phase = startupPhase(elapsedMs, ready);
  useEffect(() => {
    if (ready || phase === "show-saved-home")
      SplashScreen.hideAsync().catch(() => {});
  }, [ready, phase, sinceRetryMs]);

  if (!ready) {
    if (phase !== "show-saved-home") return null; // the native splash is still up
    return (
      <View
        testID="startup-break"
        style={{
          flex: 1,
          backgroundColor: colour.white,
          alignItems: "center",
          justifyContent: "center",
          padding: space.xl,
        }}
      >
        <Text style={{ fontSize: 18, color: colour.black }}>
          {config.resilience.startupBreakCard}
        </Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ServicesProvider services={services}>
          <SafeAreaView style={{ flex: 1, backgroundColor: colour.white }}>
            <StatusBar style="dark" />
            <AppFlow tabs={<TabShell />} />
          </SafeAreaView>
        </ServicesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
