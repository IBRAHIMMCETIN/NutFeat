import "../../global.css";
import { PlayfairDisplay_400Regular, PlayfairDisplay_600SemiBold } from "@expo-google-fonts/playfair-display";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { colorScheme } from "nativewind";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import type { ClientProfile } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import * as Notifications from "expo-notifications";
import { AuthProvider, useAuth } from "../lib/auth";
import { registerPushToken, syncReminders } from "../lib/reminders";
import { queryKeysForLink } from "../lib/live-sync";
import { gateRedirect } from "../lib/role";

void SplashScreen.preventAutoHideAsync();

// Uygulama ön plana dönünce eskimiş sorgular yeniden çekilir (diyetisyenin yaptığı güncellemeler).
focusManager.setEventListener((handleFocus) => {
  const sub = AppState.addEventListener("change", (s) => handleFocus(s === "active"));
  return () => sub.remove();
});

// Soft & Luxury paleti yalnızca açık tema içindir; sistem karanlık modu uygulamayı etkilemez.
colorScheme.set("light");

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

/**
 * Oturum, rol, KVKK onayı ve ilk kuruluma göre yönlendirme (kurallar: lib/role.ts):
 * diyetisyen → Klinik Modu; danışan → KVKK → beslenme tercihleri → sekmeler.
 */
function AuthGate() {
  const { state, api } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const signedIn = state.status === "signedIn";
  const role = state.status === "signedIn" ? state.user.role : undefined;
  const isClient = role === "CLIENT";
  const qc = useQueryClient();

  // Çıkışta önbellek temizlenir: aynı cihazda farklı rol/hesapla girişte eski veri görünmez.
  useEffect(() => {
    if (state.status === "signedOut") qc.clear();
  }, [state.status, qc]);

  const me = useQuery({ queryKey: ["me"], queryFn: api.me, enabled: signedIn });
  const clientId = state.status === "signedIn" ? state.user.clientId : "";
  const plan = useQuery({
    queryKey: ["activePlan", clientId],
    enabled: isClient && !!me.data && !me.data.kvkkConsentRequired,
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
    if (!isClient || plan.data === undefined || !prefs) return;
    void syncReminders(plan.data, prefs).catch(() => undefined);
  }, [isClient, plan.data, prefs]);

  // Expo push token kaydı (oturum başına bir kez, en iyi çaba).
  useEffect(() => {
    if (isClient && me.data && !me.data.kvkkConsentRequired) void registerPushToken(api);
  }, [isClient, me.data, api]);

  // Uygulama açıkken düşen bildirim (yeni plan, Tanita ölçümü…) ilgili ekranı anında tazeler.
  useEffect(() => {
    if (!isClient) return;
    const sub = Notifications.addNotificationReceivedListener((n) => {
      for (const key of queryKeysForLink(n.request.content.data?.link, clientId))
        void qc.invalidateQueries({ queryKey: [...key] });
    });
    return () => sub.remove();
  }, [isClient, clientId, qc]);

  // Bildirime dokunulunca ilgili ekrana git.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const link = r.notification.request.content.data?.link;
      if (typeof link === "string") router.push(link as never);
    });
    return () => sub.remove();
  }, [router]);

  useEffect(() => {
    const target = gateRedirect({ status: state.status, role, me: me.data, first: segments[0] });
    if (target) router.replace(target as never);
  }, [state.status, role, me.data, segments, router]);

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
            <Stack.Screen name="clinic" />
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
