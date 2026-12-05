/**
 * Expo Push Notifications gönderici portu. Varsayılan uygulama Expo push API'sine `fetch` ile gider;
 * testlerde sahte gönderici enjekte edilir. Gönderim en iyi çaba ilkesiyle yapılır: hata ana işlemi bozmaz.
 */
export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export interface PushSender {
  send(messages: readonly PushMessage[]): Promise<void>;
}

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const PUSH_TIMEOUT_MS = 1500;

export function createExpoPushSender(fetchImpl: typeof fetch = globalThis.fetch): PushSender {
  return {
    async send(messages) {
      if (messages.length === 0) return;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), PUSH_TIMEOUT_MS);
      try {
        const res = await fetchImpl(EXPO_PUSH_URL, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(messages.map((m) => ({ ...m, sound: "default" }))),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Expo push HTTP ${res.status}`);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
