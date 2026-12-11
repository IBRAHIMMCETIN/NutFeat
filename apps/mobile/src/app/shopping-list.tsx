import { Feather } from "@expo/vector-icons";
import {
  buildWeeklyShoppingList,
  formatShoppingItemAmount,
  planTitleWithoutClient,
  shoppingListToText,
  type FoodCategory,
} from "@nutfeat/shared";
import * as Clipboard from "expo-clipboard";
import * as Print from "expo-print";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { MealRowSkeleton } from "../components/Skeleton";
import { Body, Card, ErrorText, Eyebrow, Heading, Placeholder, Screen } from "../components/ui";
import { tapHaptic } from "../lib/haptics";
import { useActivePlan, useMe, usePlanFoods } from "../lib/queries";
import { fetchLogoDataUrl, shoppingListHtml } from "../lib/shopping-html";

/** Aktif plandaki besinlerin 7 günlük toplamı; kategori bazlı liste, kopyala ve PDF paylaş. */
export default function ShoppingListScreen() {
  const router = useRouter();
  const plan = useActivePlan();
  const me = useMe();
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const ids = useMemo(
    () => [
      ...new Set(
        (plan.data?.meals ?? []).flatMap((m) =>
          m.items.map((i) => i.foodId).filter((id): id is string => !!id),
        ),
      ),
    ],
    [plan.data],
  );
  const foods = usePlanFoods(ids);
  const list = useMemo(() => {
    if (!plan.data) return null;
    const byId = new Map((foods.data?.items ?? []).map((f) => [f.foodId, f]));
    return buildWeeklyShoppingList(plan.data, {
      categoryOf: (id) => byId.get(id)?.category as FoodCategory | undefined,
      nameOf: (id) => byId.get(id)?.displayLabel,
    });
  }, [plan.data, foods.data]);

  const clientName = ((me.data?.profile as { fullName?: string } | null)?.fullName ?? "").trim();

  const copy = async () => {
    if (!list) return;
    await Clipboard.setStringAsync(shoppingListToText(list));
    tapHaptic();
    Alert.alert("Kopyalandı", "Alışveriş listesi panoya kopyalandı.");
  };

  const pdf = async () => {
    if (!list || !plan.data) return;
    setBusy(true);
    try {
      const dietitian = me.data?.dietitian;
      const html = shoppingListHtml({
        list,
        clientName: clientName || "Danışan",
        planTitle: plan.data.title,
        dietitian: dietitian
          ? {
              name: dietitian.name,
              title: dietitian.title,
              clinicName: dietitian.clinicName,
              logoDataUrl: await fetchLogoDataUrl(dietitian.clinicLogoUrl),
            }
          : null,
      });
      if (Platform.OS === "web") {
        // Web'de tarayıcının yazdırma penceresi açılır ("PDF olarak kaydet").
        await Print.printAsync({ html });
        return;
      }
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: "Haftalık Alışveriş Listesi",
          UTI: "com.adobe.pdf",
        });
      } else {
        await Print.printAsync({ uri });
      }
    } catch {
      Alert.alert("PDF oluşturulamadı", "Lütfen tekrar deneyin.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = (key: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Screen>
      <View className="flex-row items-center gap-3 pt-2">
        <Pressable onPress={() => router.back()} hitSlop={12} className="rounded-full p-1">
          <Feather name="chevron-left" size={24} color="#2B241E" />
        </Pressable>
        <View className="flex-1 gap-1">
          <Eyebrow>Aktif Planım</Eyebrow>
          <Heading className="text-3xl">Alışveriş Listesi</Heading>
        </View>
      </View>
      <ErrorText error={plan.error ?? foods.error} />
      {plan.isLoading && <MealRowSkeleton rows={3} />}
      {plan.data === null && (
        <Placeholder title="Henüz plan yok">
          Diyetisyeniniz planınızı yayınladığında alışveriş listeniz burada oluşur.
        </Placeholder>
      )}
      {list && (
        <>
          <Body>
            {plan.data ? planTitleWithoutClient(plan.data.title, clientName) : ""} planınızdaki tüm öğün
            besinlerinin {list.days} günlük toplam miktarı. Aldıklarınızı işaretleyebilirsiniz.
          </Body>
          <View className="flex-row gap-2">
            <Pressable
              onPress={copy}
              disabled={list.itemCount === 0}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-full border border-hairline bg-ivory py-3 active:bg-champagne"
            >
              <Feather name="copy" size={16} color="#9C7A47" />
              <Text className="font-sans-medium text-sm text-accent-gold-dark">Kopyala</Text>
            </Pressable>
            <Pressable
              onPress={pdf}
              disabled={busy || list.itemCount === 0}
              className={`flex-1 flex-row items-center justify-center gap-2 rounded-full bg-accent-gold-dark py-3 ${busy ? "opacity-60" : "active:opacity-80"}`}
            >
              <Feather name="file-text" size={16} color="#FFFFFF" />
              <Text className="font-sans-medium text-sm text-white">{busy ? "Hazırlanıyor…" : "PDF"}</Text>
            </Pressable>
          </View>
          {list.groups.map((g) => (
            <Card key={g.category} className="gap-1">
              <Text className="mb-1 font-sans-semibold text-[11px] uppercase tracking-[1.5px] text-accent-gold-dark">
                {g.label}
              </Text>
              {g.items.map((item) => {
                const done = checked.has(item.key);
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => toggle(item.key)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}
                    className="flex-row items-center gap-3 border-b border-hairline py-2.5"
                  >
                    <Feather
                      name={done ? "check-square" : "square"}
                      size={18}
                      color={done ? "#7A9178" : "#C5A87C"}
                    />
                    <Text
                      className={`flex-1 font-sans text-sm ${done ? "text-text-secondary line-through" : "text-text-primary"}`}
                    >
                      {item.name}
                    </Text>
                    <Text className="font-sans-medium text-xs tabular-nums text-text-secondary">
                      {formatShoppingItemAmount(item)}
                    </Text>
                  </Pressable>
                );
              })}
            </Card>
          ))}
          {list.itemCount === 0 && <Body>Planda listelenecek besin yok.</Body>}
        </>
      )}
    </Screen>
  );
}
