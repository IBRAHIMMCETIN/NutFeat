import { Feather } from "@expo/vector-icons";
import type { AppNotification } from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { MealRowSkeleton } from "../components/Skeleton";
import { Body, Card, ErrorText, Eyebrow, Heading, Screen } from "../components/ui";
import { useAuth } from "../lib/auth";
import { useNotifications } from "../lib/queries";

type IconName = React.ComponentProps<typeof Feather>["name"];
const ICONS: Record<AppNotification["type"], IconName> = {
  MEAL_REVIEWED: "message-circle",
  LAB_REVIEWED: "file-text",
  PLAN_PUBLISHED: "calendar",
  MEASUREMENT_ADDED: "bar-chart-2",
  APPOINTMENT: "clock",
  MESSAGE: "mail",
  SYSTEM: "bell",
};

const when = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

/** Bildirim merkezi: diyetisyen yorumları, tahlil değerlendirmeleri, yeni plan ve Tanita bildirimleri. */
export default function NotificationsScreen() {
  const { api } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading, error } = useNotifications();
  const markRead = useMutation({
    mutationFn: () => api.markNotificationsRead(),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const unread = data?.unreadCount ?? 0;

  useEffect(() => {
    // Ekran açıldıktan kısa süre sonra görünenler okundu sayılır (rozet sıfırlanır).
    if (unread === 0) return;
    const t = setTimeout(() => markRead.mutate(), 1500);
    return () => clearTimeout(t);
  }, [unread]);

  const items = data?.items ?? [];
  return (
    <Screen>
      <View className="flex-row items-center gap-3 pt-2">
        <Pressable onPress={() => router.back()} hitSlop={12} className="rounded-full p-1">
          <Feather name="chevron-left" size={24} color="#2B241E" />
        </Pressable>
        <View className="gap-1">
          <Eyebrow>Bildirimler</Eyebrow>
          <Heading className="text-3xl">Bildirim Merkezi</Heading>
        </View>
      </View>
      <ErrorText error={error} />
      {isLoading && <MealRowSkeleton rows={3} />}
      {!isLoading && items.length === 0 && (
        <Card className="items-center gap-2 py-10">
          <Feather name="bell" size={24} color="#B89356" />
          <Text className="font-serif text-xl text-text-primary">Henüz bildirim yok</Text>
          <Body className="text-center">Diyetisyeninizin yorumları ve güncellemeleri burada görünecek.</Body>
        </Card>
      )}
      {items.map((n) => (
        <Pressable
          key={n.notificationId}
          onPress={() => n.link && router.push(n.link as never)}
          className={`flex-row gap-3 rounded-3xl border p-4 ${n.readAt ? "border-hairline bg-offwhite" : "border-champagne-gold/50 bg-champagne"}`}
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-ivory">
            <Feather name={ICONS[n.type]} size={18} color="#9C7A47" />
          </View>
          <View className="flex-1 gap-1">
            <View className="flex-row items-start justify-between gap-2">
              <Text className="flex-1 font-sans-semibold text-sm text-text-primary">{n.title}</Text>
              {!n.readAt && <View className="mt-1.5 h-2 w-2 rounded-full bg-champagne-gold" />}
            </View>
            <Text className="font-sans text-sm leading-5 text-text-secondary">{n.body}</Text>
            <Text className="font-sans text-[11px] text-text-secondary">{when(n.createdAt)}</Text>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}
