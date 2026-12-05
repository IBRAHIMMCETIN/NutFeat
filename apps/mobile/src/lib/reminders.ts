import { MEAL_TYPE_LABELS_TR, type DietPlan, type NotificationPrefs } from "@nutfeat/shared";
import type { ApiClient } from "@nutfeat/shared/client";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { getItem, setItem } from "./session-store";

/** Uygulama açıkken gelen bildirimler de banner olarak gösterilir. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const WATER_TIMES = ["11:00", "15:00", "19:00"] as const;
const SUPPLEMENT_TIME = "21:00";
const REMINDER_TAG = "nutfeat-reminder";

const hm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return { hour: h ?? 0, minute: m ?? 0 };
};

/** Sessiz saatler (ör. 23:00–07:00) içindeki hatırlatmalar planlanmaz. */
function inQuietHours(time: string, prefs: NotificationPrefs): boolean {
  if (!prefs.quietHoursStart || !prefs.quietHoursEnd) return false;
  const [s, e] = [prefs.quietHoursStart, prefs.quietHoursEnd];
  return s <= e ? time >= s && time < e : time >= s || time < e;
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Kişiselleştirilmiş yerel hatırlatıcıları yeniden kurar: plandaki her öğünün saatinde öğün hatırlatması,
 * gün içinde 3 su hatırlatması ve akşam takviye hatırlatması. Tercih kapalıysa ilgili tür kurulmaz.
 * Cihazda planlanır; sunucu push'una ihtiyaç duymaz (Expo Go'da da çalışır).
 */
export async function syncReminders(
  plan: DietPlan | null,
  prefs: NotificationPrefs | undefined,
): Promise<void> {
  if (Platform.OS === "web" || !prefs) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.tag === REMINDER_TAG)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  const wanted = prefs.mealReminders || prefs.waterReminders || prefs.supplementReminders;
  if (!wanted || !(await ensurePermission())) return;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Hatırlatıcılar",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const daily = (time: string, title: string, body: string, link: string) =>
    inQuietHours(time, prefs)
      ? Promise.resolve()
      : Notifications.scheduleNotificationAsync({
          content: { title, body, data: { tag: REMINDER_TAG, link } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            ...hm(time),
            ...(Platform.OS === "android" ? { channelId: "reminders" } : {}),
          },
        }).then(() => undefined);

  const jobs: Promise<void>[] = [];
  if (prefs.mealReminders && plan) {
    for (const meal of plan.meals) {
      jobs.push(
        daily(
          meal.scheduledTime,
          `${MEAL_TYPE_LABELS_TR[meal.type]} zamanı 🍽️`,
          `Hedef ${meal.targetKcal} kcal. Öğününüzü kaydetmeyi unutmayın.`,
          "/",
        ),
      );
    }
  }
  if (prefs.waterReminders) {
    for (const t of WATER_TIMES) {
      jobs.push(daily(t, "Su molası 💧", "Günlük su hedefinize bir bardak daha yaklaşın.", "/"));
    }
  }
  if (prefs.supplementReminders) {
    jobs.push(daily(SUPPLEMENT_TIME, "Akşam takviyeleri", "Bugünkü takviyelerinizi aldınız mı?", "/labs"));
  }
  await Promise.all(jobs);
}

const DEVICE_KEY = "nutfeat.deviceId";

/**
 * Expo push token'ını alıp API'ye kaydeder (diyetisyen yorumu, tahlil değerlendirmesi vb. sunucu bildirimleri).
 * EAS projectId yoksa (ör. Expo Go geliştirme) sessizce atlanır; uygulama içi bildirim merkezi yine çalışır.
 */
export async function registerPushToken(api: ApiClient): Promise<void> {
  if (Platform.OS === "web") return;
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) return;
  try {
    if (!(await ensurePermission())) return;
    const { data: expoPushToken } = await Notifications.getExpoPushTokenAsync({ projectId });
    let deviceId = await getItem(DEVICE_KEY);
    if (!deviceId) {
      deviceId = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      await setItem(DEVICE_KEY, deviceId);
    }
    await api.registerPushToken({
      deviceId,
      expoPushToken,
      platform: Platform.OS === "ios" ? "ios" : "android",
    });
  } catch {
    /* push hazırlığı en iyi çaba: hata uygulamayı etkilemez */
  }
}
