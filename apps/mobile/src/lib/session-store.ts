import type { AuthTokens } from "@nutfeat/shared/client";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "nutfeat.client.session";

/**
 * Oturum token'ları cihazda iOS Keychain / Android Keystore (expo-secure-store) ile saklanır.
 * Web önizlemesinde SecureStore olmadığı için yalnızca bellek kullanılır.
 */
let memory: AuthTokens | null = null;

export async function loadSession(): Promise<AuthTokens | null> {
  if (Platform.OS === "web") return memory;
  const raw = await SecureStore.getItemAsync(KEY);
  return raw ? (JSON.parse(raw) as AuthTokens) : null;
}

export async function saveSession(tokens: AuthTokens | null): Promise<void> {
  if (Platform.OS === "web") {
    memory = tokens;
    return;
  }
  if (tokens) await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
  else await SecureStore.deleteItemAsync(KEY);
}

/** Küçük, hassas olmayan cihaz ayarları (ör. push için cihaz kimliği). */
const memoryKv = new Map<string, string>();

export async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") return memoryKv.get(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    memoryKv.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}
