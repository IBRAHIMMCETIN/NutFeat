import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { useAuth } from "../../lib/auth";
import { MealReviewCard } from "./MealReviewCard";
import { Chip, EmptyBlock, ErrorNote, Loading } from "./ClinicUI";

type Filter = "PENDING" | "ALL";

/** Danışan detayı "Öğünler": son 14 günün öğün kayıtları; bekleyenler önce, kartta inceleme & onay. */
export function ClientMeals({ clientId }: { clientId: string }) {
  const { api } = useAuth();
  const [filter, setFilter] = useState<Filter>("PENDING");
  const q = useQuery({
    queryKey: ["clinic-meals", clientId],
    queryFn: () => api.mealLogs(clientId, 14),
    refetchInterval: 60_000,
  });
  if (q.isLoading) return <Loading />;
  const all = [...(q.data?.items ?? [])].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
  const pending = all.filter((m) => m.reviewStatus === "PENDING_REVIEW");
  const visible = filter === "PENDING" ? pending : all;
  return (
    <View style={{ gap: 14 }}>
      <ErrorNote error={q.error} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip
          label={`Bekleyen (${pending.length})`}
          active={filter === "PENDING"}
          onPress={() => setFilter("PENDING")}
        />
        <Chip label={`Tümü (${all.length})`} active={filter === "ALL"} onPress={() => setFilter("ALL")} />
      </View>
      {visible.length === 0 ? (
        <EmptyBlock icon="check-circle" title={filter === "PENDING" ? "Bekleyen öğün yok" : "Öğün kaydı yok"}>
          {filter === "PENDING"
            ? "Bu danışanın tüm öğünleri incelendi."
            : "Danışan son 14 günde öğün kaydı girmedi."}
        </EmptyBlock>
      ) : (
        visible.map((m) => <MealReviewCard key={m.mealId} meal={m} />)
      )}
    </View>
  );
}
