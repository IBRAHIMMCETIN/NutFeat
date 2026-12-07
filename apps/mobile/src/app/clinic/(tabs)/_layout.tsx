import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { clinic } from "../../../components/clinic/ClinicUI";
import { useMessageThreads } from "../../../lib/clinic-queries";

type IconName = ComponentProps<typeof Feather>["name"];

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: "index", title: "Danışanlarım", icon: "users" },
  { name: "appointments", title: "Randevular", icon: "calendar" },
  { name: "messages", title: "Mesajlar", icon: "message-circle" },
  { name: "profile", title: "Klinik", icon: "briefcase" },
];

/** Klinik Modu alt navigasyonu; Mesajlar sekmesi okunmamış rozetini taşır. %100 reklamsız. */
export default function ClinicTabsLayout() {
  const unread = useMessageThreads().data?.totalUnread ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: clinic.gold,
        tabBarInactiveTintColor: clinic.muted,
        tabBarStyle: { backgroundColor: clinic.card, borderTopColor: "#E5DCCB", height: 84, paddingTop: 8 },
        tabBarLabelStyle: { fontFamily: "PlusJakartaSans_500Medium", fontSize: 11 },
        tabBarBadgeStyle: { backgroundColor: clinic.danger, fontSize: 10 },
        sceneStyle: { backgroundColor: clinic.bg },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarAccessibilityLabel:
              t.name === "messages" && unread > 0 ? `${t.title}, ${unread} okunmamış` : t.title,
            tabBarBadge: t.name === "messages" && unread > 0 ? (unread > 99 ? "99+" : unread) : undefined,
            tabBarIcon: ({ color, size }) => <Feather name={t.icon} color={String(color)} size={size - 2} />,
          }}
        />
      ))}
    </Tabs>
  );
}
