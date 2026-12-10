import type { LabQueueItem, PendingReviewItem } from "@nutfeat/shared/client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Chip, ClinicHeader, EmptyBlock, ErrorNote, Loading, clinic } from "../../components/clinic/ClinicUI";
import { LabReviewCard } from "../../components/clinic/LabReviewCard";
import { MealReviewCard } from "../../components/clinic/MealReviewCard";
import { useAuth } from "../../lib/auth";

type Tab = "meals" | "labs";

/**
 * "Bugünkü Öğün İncelemeleri" + bekleyen tahliller kuyruğu (Klinik Modu). Danışanlarım
 * ekranındaki "Bekleyen Öğün" kartından açılır; kartlarda Hızlı Onayla / Yorumla ve Onayla.
 */
export default function ClinicReviewsScreen() {
  const { tab: initial } = useLocalSearchParams<{ tab?: string }>();
  const { api } = useAuth();
  const [tab, setTab] = useState<Tab>(initial === "labs" ? "labs" : "meals");

  const meals = useInfiniteQuery({
    queryKey: ["clinic-reviews", "pending"],
    queryFn: ({ pageParam }) => api.pendingReviews(pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: 60_000,
  });
  const labs = useInfiniteQuery({
    queryKey: ["clinic-lab-queue"],
    queryFn: ({ pageParam }) => api.labQueue("PENDING_REVIEW", pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: 4 * 60_000,
  });
  const mealItems = useMemo(() => meals.data?.pages.flatMap((p) => p.items) ?? [], [meals.data]);
  const labItems = useMemo(() => labs.data?.pages.flatMap((p) => p.items) ?? [], [labs.data]);
  const q = tab === "meals" ? meals : labs;

  const header = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip
          label={`Öğünler${mealItems.length ? ` (${mealItems.length}${meals.hasNextPage ? "+" : ""})` : ""}`}
          active={tab === "meals"}
          onPress={() => setTab("meals")}
        />
        <Chip
          label={`Tahliller${labItems.length ? ` (${labItems.length}${labs.hasNextPage ? "+" : ""})` : ""}`}
          active={tab === "labs"}
          onPress={() => setTab("labs")}
        />
      </View>
      <ErrorNote error={q.error} />
    </View>
  );
  const common = {
    contentContainerStyle: { gap: 14, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 48 },
    ListHeaderComponent: header,
    keyboardShouldPersistTaps: "handled" as const,
    refreshing: q.isRefetching && !q.isFetchingNextPage,
    onRefresh: () => void q.refetch(),
    onEndReached: () => q.hasNextPage && !q.isFetchingNextPage && void q.fetchNextPage(),
    onEndReachedThreshold: 0.4,
    ListFooterComponent: q.isFetchingNextPage ? <ActivityIndicator color={clinic.gold} /> : undefined,
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: clinic.bg }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ClinicHeader back eyebrow="Klinik Modu" title="İnceleme Kuyruğu" />
        {tab === "meals" ? (
          <FlatList<PendingReviewItem>
            {...common}
            data={mealItems}
            keyExtractor={(m) => m.mealId}
            renderItem={({ item }) => <MealReviewCard meal={item} showClient />}
            ListEmptyComponent={
              meals.isLoading ? (
                <Loading />
              ) : (
                <EmptyBlock icon="check-circle" title="Bekleyen öğün yok">
                  Tüm öğün fotoğrafları incelendi. Yeni kayıtlar geldikçe burada listelenir.
                </EmptyBlock>
              )
            }
          />
        ) : (
          <FlatList<LabQueueItem>
            {...common}
            data={labItems}
            keyExtractor={(l) => l.labId}
            renderItem={({ item }) => <LabReviewCard lab={item} showClient />}
            ListEmptyComponent={
              labs.isLoading ? (
                <Loading />
              ) : (
                <EmptyBlock icon="file-text" title="Bekleyen tahlil yok">
                  Danışanların yüklediği yeni tahliller burada değerlendirmeye düşer.
                </EmptyBlock>
              )
            }
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
