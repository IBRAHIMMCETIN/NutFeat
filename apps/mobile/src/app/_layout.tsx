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
import { AuthProvider, useAuth } from "../lib/auth";

void SplashScreen.preventAutoHideAsync();

// Soft & Luxury paleti yalnızca açık tema içindir; sistem karanlık modu uygulamayı etkilemez.
colorScheme.set("light");

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

/** Oturum ve KVKK onayına göre yönlendirme: giriş → KVKK onayı → sekmeler. */
function AuthGate() {
  const { state, api } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const signedIn = state.status === "signedIn";

  const me = useQuery({ queryKey: ["me"], queryFn: api.me, enabled: signedIn });

  useEffect(() => {
    if (state.status === "loading") return;
    const first = segments[0];
    if (!signedIn) {
      if (first !== "login") router.replace("/login");
      return;
    }
    if (!me.data) return;
    if (me.data.kvkkConsentRequired) {
      if (first !== "kvkk") router.replace("/kvkk");
    } else if (first === "login" || first === "kvkk") {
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
            <Stack.Screen name="meal-log" options={{ presentation: "modal" }} />
          </Stack>
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
