import { MEAL_TYPE_LABELS_TR, formatMacroLine } from "@nutfeat/shared";
import type { DashboardOverview, PendingReviewItem } from "@nutfeat/shared/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ImageOff, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { useApi } from "../lib/auth";
import { fmt1, fmtInt } from "../lib/format";
import { useToast } from "./Toast";
import { Avatar, Button, ErrorNote, ProgressBar } from "./ui";

type ReviewsPage = { items: PendingReviewItem[]; nextCursor: string | null };

function DayBar({
  label,
  value,
  target,
  unit = "g",
}: {
  label: string;
  value: number;
  target: number;
  unit?: string;
}) {
  const pct = target > 0 ? (value / target) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px]">
        <span className="text-text-secondary">{label}</span>
        <span className="num text-text-primary">
          {unit === "kcal" ? fmtInt(value) : fmt1(value)} / {unit === "kcal" ? fmtInt(target) : fmt1(target)}{" "}
          {unit}
        </span>
      </div>
      <ProgressBar value={pct} tone={pct > 110 ? "danger" : "gold"} label={label} />
    </div>
  );
}

/**
 * "Bugünkü Öğün İncelemeleri" kartı: tabak fotoğrafı, besin/gramaj listesi, günlük makro çubukları ve
 * "Yorumla ve Onayla" ile yorumsuz "Hızlı Onayla" aksiyonları.
 */
export function ReviewCard({ item, compact = false }: { item: PendingReviewItem; compact?: boolean }) {
  const api = useApi();
  const qc = useQueryClient();
  const toast = useToast();
  const [comment, setComment] = useState("");

  const review = useMutation({
    mutationFn: (withComment: boolean) =>
      api.reviewMeal(item.mealId, {
        clientId: item.clientId,
        date: item.date,
        ...(withComment && comment.trim() ? { comment: comment.trim() } : {}),
      }),
    // Optimistic UI: kart kuyruktan ve "Bekleyen Öğün" sayacından anında düşer; hata olursa geri gelir.
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["reviews", "pending"] });
      await qc.cancelQueries({ queryKey: ["dashboard"] });
      const previousReviews = qc.getQueryData<ReviewsPage>(["reviews", "pending"]);
      const previousDashboard = qc.getQueryData<DashboardOverview>(["dashboard"]);
      qc.setQueryData<ReviewsPage>(["reviews", "pending"], (page) =>
        page ? { ...page, items: page.items.filter((i) => i.mealId !== item.mealId) } : page,
      );
      qc.setQueryData<DashboardOverview>(["dashboard"], (d) =>
        d ? { ...d, pendingMealsCount: Math.max(0, d.pendingMealsCount - 1) } : d,
      );
      return { previousReviews, previousDashboard };
    },
    onError: (err, _withComment, ctx) => {
      if (ctx?.previousReviews) qc.setQueryData(["reviews", "pending"], ctx.previousReviews);
      if (ctx?.previousDashboard) qc.setQueryData(["dashboard"], ctx.previousDashboard);
      toast.show(
        "error",
        `${item.clientName} öğünü onaylanamadı: ${err instanceof Error ? err.message : "hata"}`,
      );
    },
    onSuccess: (_res, withComment) => {
      toast.show("success", withComment ? "Yorum gönderildi ve öğün onaylandı." : "Öğün hızlıca onaylandı.");
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["reviews"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const time = new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "long",
  }).format(new Date(item.createdAt));

  return (
    <article className="grid gap-5 rounded-2xl border border-border-soft bg-bg-canvas/70 p-5 md:grid-cols-[180px_1fr_260px]">
      <div className="flex flex-col items-center gap-2 text-center md:items-start md:text-left">
        <Avatar name={item.clientName || "?"} size="lg" />
        <p className="font-serif text-lg leading-tight text-text-primary">{item.clientName}</p>
        <p className="text-xs text-text-secondary">{time}</p>
        <span className="rounded-full bg-bg-elevated px-2.5 py-0.5 text-xs text-accent-gold-dark ring-1 ring-border-soft">
          {MEAL_TYPE_LABELS_TR[item.mealType]}
        </span>
      </div>

      <div className="flex gap-4">
        <div className="h-36 w-36 shrink-0 overflow-hidden rounded-2xl bg-bg-elevated ring-1 ring-border-soft">
          {item.photoUrl ? (
            <img
              src={item.photoUrl}
              alt={`${MEAL_TYPE_LABELS_TR[item.mealType]} fotoğrafı`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-text-secondary">
              <ImageOff className="h-5 w-5 text-accent-gold" /> Fotoğraf yok
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="num font-serif text-2xl text-text-primary">{fmtInt(item.totals.kcal)} kcal</p>
          <p className="num text-xs text-text-secondary">
            Protein {fmt1(item.totals.protein)} g · Karbonhidrat {fmt1(item.totals.carbs)} g · Yağ{" "}
            {fmt1(item.totals.fat)} g
          </p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {item.items.map((i) => (
              <li key={i.foodId}>
                <div className="flex justify-between gap-3">
                  <span className="truncate">{i.name}</span>
                  <span className="num text-text-secondary">{fmtInt(i.grams)} g</span>
                </div>
                {!compact && <p className="num text-[11px] text-text-secondary">{formatMacroLine(i)}</p>}
              </li>
            ))}
          </ul>
          {item.clientNote && (
            <p className="mt-2 text-xs italic text-text-secondary">Danışan notu: {item.clientNote}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {item.day && (
          <div className="space-y-2 rounded-xl bg-bg-elevated/70 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-gold-dark">
              Günlük Toplam
            </p>
            <DayBar label="Kalori" value={item.day.consumedKcal} target={item.day.targetKcal} unit="kcal" />
            <DayBar label="Protein" value={item.day.consumedProtein} target={item.day.targetProtein} />
            <DayBar label="Karbonhidrat" value={item.day.consumedCarbs} target={item.day.targetCarbs} />
            <DayBar label="Yağ" value={item.day.consumedFat} target={item.day.targetFat} />
          </div>
        )}
        <textarea
          className="input min-h-20 text-sm"
          placeholder="Kısa ve motive edici bir yorum yazın…"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          aria-label={`${item.clientName} için yorum`}
        />
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="flex-1"
            loading={review.isPending && review.variables === false}
            disabled={review.isPending}
            onClick={() => review.mutate(false)}
          >
            <Check className="h-4 w-4" /> Hızlı Onayla
          </Button>
          <Button
            className="flex-1"
            loading={review.isPending && review.variables === true}
            disabled={review.isPending || !comment.trim()}
            onClick={() => review.mutate(true)}
          >
            <MessageSquareText className="h-4 w-4" /> Yorumla ve Onayla
          </Button>
        </div>
        <ErrorNote error={review.error} />
      </div>
    </article>
  );
}
