import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";

type IconName = ComponentProps<typeof Feather>["name"];

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: "index", title: "Ana Sayfa", icon: "home" },
  { name: "meals", title: "Öğünler", icon: "book-open" },
  { name: "measurements", title: "Ölçümler", icon: "bar-chart-2" },
  { name: "gallery", title: "Galeri", icon: "camera" },
  { name: "labs", title: "Tahlil", icon: "file-text" },
];

/** Alt navigasyon: Ana Sayfa, Diyet/Öğünler, Ölçümler, Galeri, Tahlil/Takviye — %100 reklamsız. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#9C7A47",
        tabBarInactiveTintColor: "#6B6056",
        tabBarStyle: {
          backgroundColor: "#FAF6F0",
          borderTopColor: "#EAE0D2",
          height: 84,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontFamily: "PlusJakartaSans_500Medium", fontSize: 11 },
        sceneStyle: { backgroundColor: "#FDFBF7" },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, size }) => <Feather name={t.icon} color={String(color)} size={size - 2} />,
          }}
        />
      ))}
    </Tabs>
  );
}
