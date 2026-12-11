import {
  buildWeeklyShoppingList,
  formatShoppingItemAmount,
  shoppingListToText,
  type DietPlan,
  type FoodCategory,
} from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCopy, FileDown, ShoppingBasket } from "lucide-react";
import { useMemo, useState } from "react";
import { useApi } from "../lib/auth";
import { useBranding } from "../lib/branding";
import { downloadPdf, fileSlug, withClinicLogo, shoppingListDocDefinition } from "../lib/pdf";
import { useToast } from "./Toast";
import { Button, Card, SectionTitle } from "./ui";

/** Aktif plandan 7 günlük toplam miktarlarla kategori bazlı alışveriş listesi (kopyala / PDF). */
export function ShoppingListPanel({ plan, clientName }: { plan: DietPlan; clientName: string }) {
  const api = useApi();
  const toast = useToast();
  const branding = useBranding();
  const [busy, setBusy] = useState(false);
  const ids = useMemo(
    () => [
      ...new Set(plan.meals.flatMap((m) => m.items.map((i) => i.foodId).filter((id): id is string => !!id))),
    ],
    [plan],
  );
  const foods = useQuery({
    queryKey: ["foods-by-ids", ids.join(",")],
    queryFn: () => api.foodsByIds(ids),
    enabled: ids.length > 0,
    staleTime: 10 * 60_000,
  });
  const list = useMemo(() => {
    const byId = new Map((foods.data?.items ?? []).map((f) => [f.foodId, f]));
    return buildWeeklyShoppingList(plan, {
      categoryOf: (id) => byId.get(id)?.category as FoodCategory | undefined,
      nameOf: (id) => byId.get(id)?.displayLabel,
    });
  }, [plan, foods.data]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        shoppingListToText(list, `${clientName} — Haftalık Alışveriş Listesi`),
      );
      toast.show("success", "Alışveriş listesi panoya kopyalandı.");
    } catch {
      toast.show("error", "Panoya kopyalanamadı; tarayıcı izni gerekli olabilir.");
    }
  };
  const pdf = async () => {
    setBusy(true);
    try {
      await downloadPdf(
        shoppingListDocDefinition({
          list,
          clientName,
          planTitle: plan.title,
          branding: await withClinicLogo(branding),
        }),
        `alisveris-listesi-${fileSlug(clientName)}.pdf`,
      );
    } catch {
      toast.show("error", "PDF oluşturulamadı.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <SectionTitle
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={copy} disabled={list.itemCount === 0}>
              <ClipboardCopy className="h-4 w-4" /> Kopyala
            </Button>
            <Button variant="secondary" onClick={pdf} loading={busy} disabled={list.itemCount === 0}>
              <FileDown className="h-4 w-4" /> PDF
            </Button>
          </div>
        }
      >
        <span className="flex items-center gap-2">
          <ShoppingBasket className="h-5 w-5 text-accent-gold" strokeWidth={1.6} /> Haftalık Alışveriş Listesi
        </span>
      </SectionTitle>
      <p className="-mt-2 mb-4 text-xs text-text-secondary">
        Aktif plandaki tüm öğün besinlerinin {list.days} günlük toplam miktarı.
      </p>
      {list.itemCount === 0 ? (
        <p className="text-sm text-text-secondary">Planda listelenecek besin yok.</p>
      ) : (
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {list.groups.map((g) => (
            <div key={g.category}>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-gold-dark">
                {g.label}
              </p>
              <ul className="divide-y divide-border-soft text-sm">
                {g.items.map((item) => (
                  <li key={item.key} className="flex justify-between gap-4 py-1.5">
                    <span className="min-w-0 flex-1 break-words text-text-primary">{item.name}</span>
                    <span className="num shrink-0 font-medium text-text-secondary">
                      {formatShoppingItemAmount(item)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
