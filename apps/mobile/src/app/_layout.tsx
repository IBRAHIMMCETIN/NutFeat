import "../../global.css";
import { PlayfairDisplay_400Regular, PlayfairDisplay_600SemiBold } from "@expo-google-fonts/playfair-display";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { colorScheme } from "nativewind";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import type { ClientProfile } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import * as Notifications from "expo-notifications";
import { AuthProvider, useAuth } from "../lib/auth";
import { registerPushToken, syncReminders } from "../lib/reminders";

void SplashScreen.preventAutoHideAsync();

// Soft & Luxury paleti yalnızca açık tema içindir; sistem karanlık modu uygulamayı etkilemez.
colorScheme.set("light");

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

/** Oturum, KVKK onayı ve ilk kuruluma göre yönlendirme: giriş → KVKK → beslenme tercihleri → sekmeler. */
function AuthGate() {
  const { state, api } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const signedIn = state.status === "signedIn";

  const me = useQuery({ queryKey: ["me"], queryFn: api.me, enabled: signedIn });
  const clientId = state.status === "signedIn" ? state.user.clientId : "";
  const plan = useQuery({
    queryKey: ["activePlan", clientId],
    enabled: signedIn && !!me.data && !me.data.kvkkConsentRequired,
    queryFn: async () => {
      try {
        return await api.activeDietPlan(clientId);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
  const prefs = (me.data?.profile as ClientProfile | null | undefined)?.notificationPrefs;

  // Kişiselleştirilmiş hatırlatıcılar plan ve tercihler değiştikçe yeniden kurulur.
  useEffect(() => {
    if (!signedIn || plan.data === undefined || !prefs) return;
    void syncReminders(plan.data, prefs).catch(() => undefined);
  }, [signedIn, plan.data, prefs]);

  // Expo push token kaydı (oturum başına bir kez, en iyi çaba).
  useEffect(() => {
    if (signedIn && me.data && !me.data.kvkkConsentRequired) void registerPushToken(api);
  }, [signedIn, me.data, api]);

  // Bildirime dokunulunca ilgili ekrana git.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const link = r.notification.request.content.data?.link;
      if (typeof link === "string") router.push(link as never);
    });
    return () => sub.remove();
  }, [router]);

  useEffect(() => {
    if (state.status === "loading") return;
    const first = segments[0];
    if (!signedIn) {
      if (first !== "login") router.replace("/login");
      return;
    }
    if (!me.data) return;
    if (me.data.kvkkConsentRequired) {
      // Onay ekranından açılan tam metin (/legal) yönlendirmeyle kapatılmaz.
      if (first !== "kvkk" && first !== "legal") router.replace("/kvkk");
    } else if (me.data.dietaryOnboardingRequired) {
      if (first !== "dietary-setup") router.replace("/dietary-setup");
    } else if (first === "login" || first === "kvkk" || first === "dietary-setup") {
      router.replace("/");
    }
  }, [state.status, signedIn, me.data, segments, router]);

  return null;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="dark" />
          <AuthGate />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F8F4ED" } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="login" />
            <Stack.Screen name="kvkk" options={{ gestureEnabled: false }} />
            <Stack.Screen name="dietary-setup" options={{ gestureEnabled: false }} />
            <Stack.Screen name="meal-log" options={{ presentation: "modal" }} />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="shopping-list" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="messages" />
            <Stack.Screen name="progress-photos" />
            <Stack.Screen name="legal" />
          </Stack>
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
