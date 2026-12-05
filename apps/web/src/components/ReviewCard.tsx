import { MEAL_TYPE_LABELS_TR, measureLabel } from "@nutfeat/shared";
import type { DashboardOverview, PendingReviewItem } from "@nutfeat/shared/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, ImageOff, MessageSquareText } from "lucide-react";
import { useRef, useState } from "react";
import { useApi } from "../lib/auth";
import { fmt1, fmtInt } from "../lib/format";
import { EmojiPicker } from "./EmojiPicker";
import { MacroLine } from "./MacroLine";
import { ReviewStatusBadge } from "./ReviewStatusBadge";
import { useToast } from "./Toast";
import { Avatar, Button, ErrorNote, ProgressBar } from "./ui";

type ReviewsPage = { items: PendingReviewItem[]; nextCursor: string | null };
type Action = "approve" | "comment" | "flag";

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

const SUCCESS: Record<Action, string> = {
  approve: "Öğün hızlıca onaylandı.",
  comment: "Yorum gönderildi ve öğün onaylandı.",
  flag: "Öğün “Plana Uygun Değil” olarak işaretlendi.",
};

/**
 * Öğün inceleme kartı: tabak fotoğrafı, besin/gramaj listesi, günlük makro çubukları ve aksiyonlar:
 * "Hızlı Onayla", "Yorumla ve Onayla", "Plana Uygun Değil" (dikkat notu). `mode="reviewed"` iken
 * (İncelenenler sekmesi) durum ve yorum gösterilir, yorum düzenlenebilir.
 */
export function ReviewCard({
  item,
  compact = false,
  mode = "pending",
}: {
  item: PendingReviewItem;
  compact?: boolean;
  mode?: "pending" | "reviewed";
}) {
  const api = useApi();
  const qc = useQueryClient();
  const toast = useToast();
  const [comment, setComment] = useState(mode === "reviewed" ? (item.dietitianComment ?? "") : "");
  const [editing, setEditing] = useState(mode === "pending");
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  const review = useMutation({
    mutationFn: (action: Action) =>
      api.reviewMeal(item.mealId, {
        clientId: item.clientId,
        date: item.date,
        outcome: action === "flag" ? "NEEDS_REVISION" : "APPROVED",
        ...(action !== "approve" && comment.trim() ? { comment: comment.trim() } : {}),
      }),
    // Optimistic UI: bekleyen kart kuyruktan ve "Bekleyen Öğün" sayacından anında düşer; hata olursa geri gelir.
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["reviews"] });
      await qc.cancelQueries({ queryKey: ["dashboard"] });
      const previousReviews = qc.getQueryData<ReviewsPage>(["reviews", "pending"]);
      const previousDashboard = qc.getQueryData<DashboardOverview>(["dashboard"]);
      if (mode === "pending") {
        qc.setQueryData<ReviewsPage>(["reviews", "pending"], (page) =>
          page ? { ...page, items: page.items.filter((i) => i.mealId !== item.mealId) } : page,
        );
        qc.setQueryData<DashboardOverview>(["dashboard"], (d) =>
          d ? { ...d, pendingMealsCount: Math.max(0, d.pendingMealsCount - 1) } : d,
        );
      }
      return { previousReviews, previousDashboard };
    },
    onError: (err, _action, ctx) => {
      if (ctx?.previousReviews) qc.setQueryData(["reviews", "pending"], ctx.previousReviews);
      if (ctx?.previousDashboard) qc.setQueryData(["dashboard"], ctx.previousDashboard);
      toast.show(
        "error",
        `${item.clientName} öğünü kaydedilemedi: ${err instanceof Error ? err.message : "hata"}`,
      );
    },
    onSuccess: (_res, action) => {
      toast.show("success", mode === "reviewed" ? "İnceleme güncellendi." : SUCCESS[action]);
      if (mode === "reviewed") setEditing(false);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["reviews"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
      void qc.invalidateQueries({ queryKey: ["client-meals", item.clientId] });
    },
  });

  const time = new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "long",
  }).format(new Date(item.createdAt));
  const reviewedAt =
    item.reviewedAt &&
    new Intl.DateTimeFormat("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
      day: "numeric",
      month: "short",
    }).format(new Date(item.reviewedAt));
  const flagged = item.reviewStatus === "NEEDS_REVISION";

  return (
    <article className="grid gap-5 rounded-2xl border border-hairline bg-ivory/70 p-5 md:grid-cols-[150px_minmax(0,1fr)_250px]">
      <div className="flex flex-col items-center gap-2 text-center md:items-start md:text-left">
        <Avatar name={item.clientName || "?"} size="lg" src={item.clientAvatarUrl} />
        <p className="font-serif text-lg leading-tight text-text-primary">{item.clientName}</p>
        <p className="text-xs text-text-secondary">{time}</p>
        <span className="rounded-full bg-champagne px-2.5 py-0.5 text-xs text-champagne-gold ring-1 ring-hairline">
          {MEAL_TYPE_LABELS_TR[item.mealType]}
        </span>
        {mode === "reviewed" && <ReviewStatusBadge status={item.reviewStatus} />}
      </div>

      <div className="flex gap-4">
        <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-champagne ring-1 ring-hairline">
          {item.photoUrl ? (
            <img
              src={item.photoUrl}
              alt={`${MEAL_TYPE_LABELS_TR[item.mealType]} fotoğrafı`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-text-secondary">
              <ImageOff className="h-5 w-5 text-champagne-gold" /> Fotoğraf yok
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="num font-serif text-2xl text-text-primary">{fmtInt(item.totals.kcal)} kcal</p>
          <MacroLine macros={item.totals} withKcal={false} className="text-xs text-text-secondary" />
          <ul className="mt-3 space-y-1.5 text-sm">
            {item.items.map((i, idx) => (
              <li key={`${i.foodId}-${idx}`}>
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0 flex-1 break-words leading-snug" title={i.name}>
                    {i.name}
                  </span>
                  <span className="num shrink-0 whitespace-nowrap text-text-secondary">
                    {fmtInt(i.grams)} {measureLabel(i)}
                  </span>
                </div>
                {!compact && <MacroLine macros={i} className="text-[11px] text-text-secondary" />}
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
          <div className="space-y-2 rounded-xl bg-champagne/70 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-champagne-gold">
              Günlük Toplam
            </p>
            <DayBar label="Kalori" value={item.day.consumedKcal} target={item.day.targetKcal} unit="kcal" />
            <DayBar label="Protein" value={item.day.consumedProtein} target={item.day.targetProtein} />
            <DayBar label="Karbonhidrat" value={item.day.consumedCarbs} target={item.day.targetCarbs} />
            <DayBar label="Yağ" value={item.day.consumedFat} target={item.day.targetFat} />
          </div>
        )}
      </div>

      {/* Alt satır: geniş yatay yorum alanı (≈ %68) + aksiyon butonları (sağda). */}
      <div className="md:col-span-3">
        {mode === "reviewed" && !editing ? (
          <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
            <div
              className={`flex-1 rounded-xl border px-4 py-3 text-sm md:basis-[68%] ${flagged ? "border-status-danger/30 bg-status-danger/5" : "border-hairline bg-offwhite"}`}
            >
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                Diyetisyen yorumu{reviewedAt ? ` · ${reviewedAt}` : ""}
              </p>
              <p className="text-text-primary">{item.dietitianComment ?? "Yorumsuz onaylandı."}</p>
            </div>
            <div className="flex md:basis-[32%] md:items-center">
              <Button variant="secondary" className="w-full" onClick={() => setEditing(true)}>
                <MessageSquareText className="h-4 w-4" /> Yorumu Düzenle
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
            <div className="relative md:basis-[68%]">
              <textarea
                ref={textRef}
                rows={3}
                className="input no-scrollbar h-full min-h-24 resize-none pr-14 text-sm"
                placeholder="Kısa ve motive edici bir yorum yazın… (Plana Uygun Değil için yönlendirici bir not önerilir)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                aria-label={`${item.clientName} için yorum`}
              />
              <div className="absolute bottom-2.5 right-2.5">
                <EmojiPicker targetRef={textRef} value={comment} onChange={setComment} />
              </div>
            </div>
            {mode === "pending" ? (
              <div className="grid grid-cols-2 gap-2 md:basis-[32%] md:grid-cols-1">
                <Button
                  variant="secondary"
                  loading={review.isPending && review.variables === "approve"}
                  disabled={review.isPending}
                  onClick={() => review.mutate("approve")}
                >
                  <Check className="h-4 w-4" /> Hızlı Onayla
                </Button>
                <Button
                  loading={review.isPending && review.variables === "comment"}
                  disabled={review.isPending || !comment.trim()}
                  onClick={() => review.mutate("comment")}
                >
                  <MessageSquareText className="h-4 w-4" /> Yorumla ve Onayla
                </Button>
                <button
                  type="button"
                  disabled={review.isPending}
                  onClick={() => {
                    if (!comment.trim()) {
                      textRef.current?.focus();
                      toast.show(
                        "error",
                        "Danışanı yönlendirmek için kısa bir dikkat notu yazmanız önerilir.",
                      );
                      return;
                    }
                    review.mutate("flag");
                  }}
                  className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-status-danger/40 bg-status-danger/5 px-4 py-2.5 text-sm font-medium text-status-danger transition hover:bg-status-danger/10 disabled:opacity-50 md:col-span-1"
                >
                  <AlertTriangle className="h-4 w-4" /> Plana Uygun Değil
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 md:basis-[32%] md:grid-cols-1">
                <Button
                  loading={review.isPending && review.variables !== "flag"}
                  disabled={review.isPending}
                  onClick={() => review.mutate(comment.trim() ? "comment" : "approve")}
                >
                  <Check className="h-4 w-4" /> Onaylı Kaydet
                </Button>
                <button
                  type="button"
                  disabled={review.isPending}
                  onClick={() => review.mutate("flag")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-status-danger/40 bg-status-danger/5 px-3 py-2.5 text-sm font-medium text-status-danger transition hover:bg-status-danger/10 disabled:opacity-50"
                >
                  <AlertTriangle className="h-4 w-4" /> Plana Uygun Değil
                </button>
                <Button
                  variant="ghost"
                  className="col-span-2 md:col-span-1"
                  onClick={() => setEditing(false)}
                >
                  Vazgeç
                </Button>
              </div>
            )}
          </div>
        )}
        <div className="mt-2">
          <ErrorNote error={review.error} />
        </div>
      </div>
    </article>
  );
}
