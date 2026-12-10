import { Feather } from "@expo/vector-icons";
import { isoDateInTimeZone } from "@nutfeat/shared";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "../../../components/Avatar";
import {
  Chip,
  ClinicHeader,
  EmptyBlock,
  ErrorNote,
  Loading,
  MiniProgress,
  clinic,
  cs,
} from "../../../components/clinic/ClinicUI";
import { useDisplayName } from "../../../lib/clinic-me";
import { useClinicClients, useClinicDashboard, usePendingLabs } from "../../../lib/clinic-queries";
import {
  CLIENT_FILTERS,
  dayProgress,
  filterClients,
  goalLabel,
  pendingReviewSummary,
  relativeTimeTr,
  type ClientFilter,
} from "../../../lib/clinic";
import { tapHaptic } from "../../../lib/haptics";

const nf0 = new Intl.NumberFormat("tr-TR");
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

function Kpi({
  label,
  value,
  hint,
  a11y,
  onPress,
}: {
  label: string;
  value: string;
  hint?: string;
  a11y?: string;
  onPress?: () => void;
}) {
  const body = (
    <>
      <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 11 }} numberOfLines={2}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text className="font-serif text-text-primary" style={{ fontSize: 22 }}>
          {value}
        </Text>
        {onPress && <Feather name="chevron-right" size={16} color={clinic.goldDark} />}
      </View>
      {hint ? (
        <Text className="font-sans text-text-secondary" style={{ fontSize: 10 }} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </>
  );
  const style = [cs.card, { flex: 1, gap: 4, paddingHorizontal: 12, paddingVertical: 12 }];
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <Pressable
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${a11y ?? value}. İnceleme kuyruğunu aç`}
      style={[...style, { borderColor: clinic.gold }]}
    >
      {body}
    </Pressable>
  );
}

/** Danışanlarım: arama + hızlı filtreli aktif danışan listesi; her kartta bugünkü su/adım/uyku özeti. */
export default function ClinicClientsScreen() {
  const router = useRouter();
  const name = useDisplayName();
  const clients = useClinicClients();
  const dash = useClinicDashboard();
  const labs = usePendingLabs();
  const firstLabPage = labs.data?.pages[0];
  const pending = pendingReviewSummary(
    dash.data ? { count: dash.data.pendingMealsCount, capped: dash.data.pendingMealsCapped } : null,
    firstLabPage ? { count: firstLabPage.items.length, capped: !!firstLabPage.nextCursor } : null,
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ClientFilter>("ALL");
  const now = new Date();
  const today = clients.date ?? isoDateInTimeZone(now);

  const visible = useMemo(
    () => filterClients(clients.items, { query, filter, now, today }),
    // `now` her çizimde yenilenir; filtre sonucu yalnızca veri/arama değişince yeniden hesaplanır.
    [clients.items, query, filter, today],
  );

  const header = (
    <View style={{ gap: 14, paddingBottom: 4 }}>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Kpi label="Aktif Danışan" value={dash.data ? nf0.format(dash.data.activeClientsCount) : "—"} />
        <Kpi
          label="Bekleyen Öğün & Tahlil"
          value={pending.value}
          hint={pending.hint}
          a11y={pending.a11y}
          onPress={() => router.push("/clinic/reviews" as never)}
        />
        <Kpi
          label="Günlük Uyum"
          value={dash.data?.avgDailyAdherencePct != null ? `%${dash.data.avgDailyAdherencePct}` : "—"}
        />
      </View>
      <View style={[cs.row, cs.input, { gap: 8, paddingVertical: 0 }]}>
        <Feather name="search" size={18} color={clinic.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Ad, e-posta veya hedef ara"
          placeholderTextColor="#6B605680"
          accessibilityLabel="Danışan ara"
          autoCorrect={false}
          returnKeyType="search"
          style={{
            flex: 1,
            minHeight: 46,
            fontFamily: "PlusJakartaSans_400Regular",
            fontSize: 15,
            color: clinic.text,
          }}
        />
        {!!query && (
          <Pressable
            onPress={() => setQuery("")}
            accessibilityLabel="Aramayı temizle"
            hitSlop={10}
            style={{ width: 32, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Feather name="x-circle" size={18} color={clinic.muted} />
          </Pressable>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {CLIENT_FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} active={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </ScrollView>
      <ErrorNote error={clients.error} />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: clinic.bg }} edges={["top"]}>
      <ClinicHeader eyebrow={name ? `Klinik Modu · ${name}` : "Klinik Modu"} title="Danışanlarım" />
      <FlatList
        data={visible}
        keyExtractor={(c) => c.clientId}
        contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 }}
        ListHeaderComponent={header}
        refreshing={clients.isRefetching && !clients.isFetchingNextPage}
        onRefresh={() => {
          void clients.refetch();
          void dash.refetch();
        }}
        onEndReached={() =>
          clients.hasNextPage && !clients.isFetchingNextPage && void clients.fetchNextPage()
        }
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          clients.isFetchingNextPage ? <ActivityIndicator color={clinic.gold} /> : undefined
        }
        ListEmptyComponent={
          clients.isLoading ? (
            <Loading />
          ) : (
            <EmptyBlock
              icon="users"
              title={query || filter !== "ALL" ? "Eşleşen danışan yok" : "Henüz danışan yok"}
            >
              {query || filter !== "ALL"
                ? "Aramayı veya filtreyi değiştirerek tekrar deneyin."
                : "Danışan davetleri web panelinden gönderilir; kabul edilenler burada listelenir."}
            </EmptyBlock>
          )
        }
        renderItem={({ item: c }) => {
          const p = dayProgress(c.day, c.targets);
          const weight = c.insights?.latestWeightKg;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${c.fullName} danışan detayı`}
              onPress={() => {
                tapHaptic();
                router.push(`/clinic/client/${c.clientId}` as never);
              }}
              style={({ pressed }) => [cs.card, { opacity: pressed ? 0.85 : 1 }]}
            >
              <View style={cs.row}>
                <Avatar name={c.fullName} uri={c.avatarUrl} size="md" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text
                    className="font-sans-semibold text-text-primary"
                    style={{ fontSize: 16 }}
                    numberOfLines={1}
                  >
                    {c.fullName}
                  </Text>
                  <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }} numberOfLines={1}>
                    {goalLabel(c.goal)} · {weight != null ? `${nf1.format(weight)} kg` : "Ölçüm yok"}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 2 }}>
                  {c.day?.adherencePct != null && (
                    <Text className="font-serif" style={{ fontSize: 18, color: clinic.goldDark }}>
                      %{c.day.adherencePct}
                    </Text>
                  )}
                  <Text className="font-sans text-text-secondary" style={{ fontSize: 11 }}>
                    {relativeTimeTr(c.insights?.lastActivityAt, now)}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 14 }}>
                <MiniProgress
                  icon="droplet"
                  label="Su"
                  value={`${nf1.format(p.water.current / 1000)} / ${nf1.format(p.water.target / 1000)} L`}
                  pct={p.water.pct}
                />
                <MiniProgress
                  icon="activity"
                  label="Adım"
                  value={`${nf0.format(p.steps.current)}`}
                  pct={p.steps.pct}
                />
                <MiniProgress
                  icon="moon"
                  label="Uyku"
                  value={p.sleep.current ? `${nf1.format(p.sleep.current)} sa` : "—"}
                  pct={p.sleep.pct}
                />
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
