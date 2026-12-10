import { MEAL_TYPE_LABELS_TR } from "@nutfeat/shared";
import type { DashboardOverview, MealLogView, PendingReviewItem } from "@nutfeat/shared/client";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { useAuth } from "../../lib/auth";
import { removeFromQueue, reviewBody, type ReviewAction } from "../../lib/clinic-review";
import { errorHaptic, successHaptic } from "../../lib/haptics";
import { Avatar } from "../Avatar";
import { ClinicButton, ClinicCard, ErrorNote, Muted, StatusPill, clinic, cs } from "./ClinicUI";

const nf0 = new Intl.NumberFormat("tr-TR");
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));

type Meal = MealLogView & Partial<Pick<PendingReviewItem, "clientName" | "clientAvatarUrl" | "day">>;
type Queue = InfiniteData<{ items: PendingReviewItem[]; nextCursor: string | null }, string | null>;

const STATUS = {
  PENDING_REVIEW: { label: "İnceleme bekliyor", tone: "warning" },
  REVIEWED: { label: "Onaylandı", tone: "success" },
  NEEDS_REVISION: { label: "Plana uygun değil", tone: "danger" },
} as const;

/**
 * Öğün inceleme kartı (Klinik Modu): fotoğraf, besinler, makro toplamı, danışan notu ve
 * "Hızlı Onayla" (yorumsuz) / "Yorumla ve Onayla" / "Plana Uygun Değil". Bekleyen kart kuyruktan
 * ve "Bekleyen Öğün" sayacından anında düşer (Optimistic UI); hata olursa geri gelir.
 */
export function MealReviewCard({ meal, showClient = false }: { meal: Meal; showClient?: boolean }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const [comment, setComment] = useState(meal.dietitianComment ?? "");
  const [editing, setEditing] = useState(meal.reviewStatus === "PENDING_REVIEW");
  const [photoOpen, setPhotoOpen] = useState(false);

  const review = useMutation({
    mutationFn: (action: ReviewAction) => api.reviewMeal(meal.mealId, reviewBody(action, meal, comment)),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["clinic-reviews", "pending"] });
      const prevQueue = qc.getQueryData<Queue>(["clinic-reviews", "pending"]);
      const prevDash = qc.getQueryData<DashboardOverview>(["clinic-dashboard"]);
      if (meal.reviewStatus === "PENDING_REVIEW") {
        qc.setQueryData<Queue>(
          ["clinic-reviews", "pending"],
          (d) => removeFromQueue(d, meal.mealId) as Queue,
        );
        qc.setQueryData<DashboardOverview>(["clinic-dashboard"], (d) =>
          d ? { ...d, pendingMealsCount: Math.max(0, d.pendingMealsCount - 1) } : d,
        );
      }
      return { prevQueue, prevDash };
    },
    onError: (_e, _a, ctx) => {
      errorHaptic();
      if (ctx?.prevQueue) qc.setQueryData(["clinic-reviews", "pending"], ctx.prevQueue);
      if (ctx?.prevDash) qc.setQueryData(["clinic-dashboard"], ctx.prevDash);
    },
    onSuccess: () => {
      successHaptic();
      setEditing(false);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["clinic-reviews"] });
      void qc.invalidateQueries({ queryKey: ["clinic-dashboard"] });
      void qc.invalidateQueries({ queryKey: ["clinic-meals", meal.clientId] });
      void qc.invalidateQueries({ queryKey: ["clinic-summaries", meal.clientId] });
    },
  });

  const s = STATUS[meal.reviewStatus];
  const t = meal.totals;
  return (
    <ClinicCard>
      {showClient && meal.clientName && (
        <Pressable
          onPress={() => router.push(`/clinic/client/${meal.clientId}?section=meals` as never)}
          accessibilityRole="button"
          accessibilityLabel={`${meal.clientName} danışan detayı`}
          style={cs.row}
        >
          <Avatar name={meal.clientName} uri={meal.clientAvatarUrl} size="sm" />
          <View style={{ flex: 1 }}>
            <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 15 }} numberOfLines={1}>
              {meal.clientName}
            </Text>
            {meal.day?.adherencePct != null && (
              <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
                Günlük uyum %{meal.day.adherencePct} · {nf0.format(meal.day.consumedKcal)} /{" "}
                {nf0.format(meal.day.targetKcal)} kcal
              </Text>
            )}
          </View>
        </Pressable>
      )}
      <View style={[cs.row, { justifyContent: "space-between" }]}>
        <View style={{ flex: 1 }}>
          <Text className="font-serif text-text-primary" style={{ fontSize: 18 }}>
            {MEAL_TYPE_LABELS_TR[meal.mealType]}
          </Text>
          <Muted>{dateLabel(meal.date)}</Muted>
        </View>
        <StatusPill label={s.label} tone={s.tone} />
      </View>

      {meal.photoUrl ? (
        <Pressable
          onPress={() => setPhotoOpen((v) => !v)}
          accessibilityRole="imagebutton"
          accessibilityLabel={photoOpen ? "Fotoğrafı küçült" : "Fotoğrafı büyüt"}
        >
          <Image
            source={{ uri: meal.photoUrl }}
            resizeMode="cover"
            style={{ width: "100%", aspectRatio: photoOpen ? 3 / 4 : 4 / 3, borderRadius: 14 }}
          />
        </Pressable>
      ) : (
        <Muted>Fotoğraf eklenmemiş.</Muted>
      )}

      <View style={{ gap: 6 }}>
        {meal.items.map((it, i) => (
          <View key={`${it.foodId}-${i}`} style={[cs.row, { justifyContent: "space-between" }]}>
            <Text className="font-sans text-text-primary" style={{ flex: 1, fontSize: 14 }}>
              {it.name}
            </Text>
            <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
              {nf1.format(it.grams)} {it.measure === "ml" ? "ml" : "g"} · {nf0.format(it.kcal)} kcal
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[
          ["Kalori", `${nf0.format(t.kcal)}`],
          ["Protein", `${nf1.format(t.protein)} g`],
          ["Karb.", `${nf1.format(t.carbs)} g`],
          ["Yağ", `${nf1.format(t.fat)} g`],
        ].map(([k, v]) => (
          <View key={k} style={{ flex: 1, borderRadius: 12, backgroundColor: clinic.bg, padding: 8, gap: 2 }}>
            <Text className="font-sans text-text-secondary" style={{ fontSize: 10 }}>
              {k}
            </Text>
            <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 12 }} numberOfLines={1}>
              {v}
            </Text>
          </View>
        ))}
      </View>
      {meal.clientNote ? (
        <View style={{ borderRadius: 12, backgroundColor: clinic.track, padding: 10 }}>
          <Muted>Danışan notu: {meal.clientNote}</Muted>
        </View>
      ) : null}

      {!editing && meal.dietitianComment ? (
        <View style={{ borderLeftWidth: 3, borderLeftColor: clinic.gold, paddingLeft: 10 }}>
          <Text className="font-sans text-text-primary" style={{ fontSize: 14, lineHeight: 20 }}>
            {meal.dietitianComment}
          </Text>
        </View>
      ) : null}

      {editing ? (
        <>
          <TextInput
            value={comment}
            onChangeText={setComment}
            multiline
            maxLength={1000}
            placeholder="Geri bildiriminiz (ör. porsiyon, yağ kullanımı, tebrik)…"
            placeholderTextColor="#6B605680"
            accessibilityLabel="Diyetisyen yorumu"
            style={[cs.input, { minHeight: 72, textAlignVertical: "top", paddingTop: 12 }]}
          />
          <ErrorNote error={review.error} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <ClinicButton
                title="Hızlı Onayla"
                icon="check"
                variant="secondary"
                compact
                disabled={review.isPending}
                onPress={() => review.mutate("approve")}
              />
            </View>
            <View style={{ flex: 1 }}>
              <ClinicButton
                title="Yorumla ve Onayla"
                icon="message-square"
                compact
                disabled={!comment.trim()}
                loading={review.isPending && review.variables === "comment"}
                onPress={() => review.mutate("comment")}
              />
            </View>
          </View>
          <ClinicButton
            title="Plana Uygun Değil"
            icon="alert-triangle"
            variant="danger"
            compact
            disabled={review.isPending}
            loading={review.isPending && review.variables === "flag"}
            onPress={() => review.mutate("flag")}
          />
        </>
      ) : (
        <ClinicButton
          title={meal.dietitianComment ? "Yorumu Düzenle" : "Yorum Ekle"}
          icon="edit-3"
          variant="secondary"
          compact
          onPress={() => setEditing(true)}
        />
      )}
    </ClinicCard>
  );
}
