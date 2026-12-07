import {
  CreateDietPlanInputSchema,
  MEAL_TYPES,
  MEAL_TYPE_LABELS_TR,
  findDietaryConflicts,
  isoDateInTimeZone,
  type DailyTargets,
  type Food,
  type FoodLike,
  type MealType,
} from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AmountInput } from "../components/AmountInput";
import { ClinicalTargetBand } from "../components/ClinicalProfile";
import { DietaryAlertStrip, DietaryConflictBadge } from "../components/DietaryInfo";
import { FoodSearch } from "../components/FoodSearch";
import { NoteField } from "../components/NoteField";
import { FoodStateBadge } from "../components/FoodStateBadge";
import { MacroLine } from "../components/MacroLine";
import { PageSkeleton } from "../components/Skeleton";
import { TargetsFields } from "../components/TargetsFields";
import { Button, Card, ErrorNote, Field, PageHeader, ProgressBar, SectionTitle } from "../components/ui";
import { useApi } from "../lib/auth";
import { fmt1, fmtInt } from "../lib/format";
import {
  DEFAULT_MEAL_TIMES,
  draftItemName,
  effectiveGrams,
  mealTotals,
  planTotals,
  rescaleMealTargets,
  targetKcalGap,
  type DraftFood,
  type DraftMeal,
} from "../lib/plan-math";

let keySeq = 0;
const nextKey = () => `k${++keySeq}`;

function newMeal(type: MealType, targetKcal: number): DraftMeal {
  return { key: nextKey(), type, scheduledTime: DEFAULT_MEAL_TIMES[type], targetKcal, note: "", items: [] };
}

/** Günlük kalori hedefini varsayılan 4 öğüne paylaştırır (25/35/10/30). */
function defaultMeals(kcal: number): DraftMeal[] {
  const breakfast = Math.round(kcal * 0.25);
  const lunch = Math.round(kcal * 0.35);
  const snack = Math.round(kcal * 0.1);
  // Yuvarlama farkı akşam öğününe yansıtılır; toplam günlük hedefe birebir eşit olur.
  return [
    newMeal("BREAKFAST", breakfast),
    newMeal("LUNCH", lunch),
    newMeal("SNACK_2", snack),
    newMeal("DINNER", kcal - breakfast - lunch - snack),
  ];
}

function MacroRow({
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
  const tone = pct > 110 ? "danger" : pct >= 90 ? "success" : "gold";
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-text-secondary">{label}</span>
        <span className="num text-text-primary">
          {unit === "kcal" ? fmtInt(value) : fmt1(value)} / {unit === "kcal" ? fmtInt(target) : fmt1(target)}{" "}
          {unit}
        </span>
      </div>
      <ProgressBar value={pct} tone={tone} label={label} />
    </div>
  );
}

/**
 * Diyet planı editörü. mode="edit": aktif plan (öğünler, besinler, adet/gramajlar, saatler, notlar,
 * hedefler) forma dolu yüklenir; yayınlanınca yeni sürüm olur ve önceki plan arşivlenir.
 */
export function DietPlanEditorPage({ mode = "new" }: { mode?: "new" | "edit" }) {
  const { clientId = "" } = useParams();
  const api = useApi();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const client = useQuery({ queryKey: ["client", clientId], queryFn: () => api.getClient(clientId) });
  const active = useQuery({
    queryKey: ["plan", clientId],
    queryFn: () => api.activeDietPlan(clientId),
    enabled: mode === "edit",
  });
  const planFoodIds = [
    ...new Set(
      (active.data?.meals ?? []).flatMap((m) =>
        m.items.map((i) => i.foodId).filter((id): id is string => !!id),
      ),
    ),
  ];
  const planFoods = useQuery({
    queryKey: ["foods-by-ids", planFoodIds.join(",")],
    queryFn: () => api.foodsByIds(planFoodIds),
    enabled: mode === "edit" && planFoodIds.length > 0,
  });
  const [skippedFreeItems, setSkippedFreeItems] = useState(0);

  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(isoDateInTimeZone(new Date()));
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [targets, setTargets] = useState<DailyTargets | null>(null);
  const [meals, setMeals] = useState<DraftMeal[]>([]);
  const [validationError, setValidationError] = useState<Error | null>(null);

  useEffect(() => {
    if (mode !== "new" || !client.data || targets) return;
    setTargets(client.data.targets);
    setMeals(defaultMeals(client.data.targets.kcal));
    setTitle(`${client.data.fullName.trim()} — Beslenme Planı`);
  }, [mode, client.data, targets]);

  // Düzenleme: aktif planı ve besinlerini forma doldur.
  useEffect(() => {
    if (mode !== "edit" || targets || !active.data) return;
    if (planFoodIds.length > 0 && !planFoods.data) return;
    const plan = active.data;
    const foodById = new Map<string, DraftFood>((planFoods.data?.items ?? []).map((f) => [f.foodId, f]));
    let skipped = 0;
    setTitle(plan.title);
    setStartDate(plan.startDate);
    setEndDate(plan.endDate ?? "");
    setNotes(plan.notes ?? "");
    setTargets(plan.dailyTargets);
    setMeals(
      plan.meals.map((m) => ({
        key: nextKey(),
        type: m.type,
        scheduledTime: m.scheduledTime,
        targetKcal: m.targetKcal,
        note: m.note ?? "",
        items: m.items.flatMap((i) => {
          const food = i.foodId ? foodById.get(i.foodId) : undefined;
          if (!food) {
            skipped++;
            return [];
          }
          return [
            {
              key: nextKey(),
              food,
              grams: i.grams,
              portion: i.portion ? { key: i.portion.key, count: i.portion.count } : null,
            },
          ];
        }),
      })),
    );
    setSkippedFreeItems(skipped);
  }, [mode, targets, active.data, planFoods.data, planFoodIds.length]);

  const totals = useMemo(() => planTotals(meals), [meals]);
  // Danışanın alerjen / beslenme tarzı / tüketmediği besinleriyle eşleşme (bilgilendirici, engellemez).
  const conflictsOf = (food: FoodLike) => findDietaryConflicts(food, client.data);
  const usedTypes = new Set(meals.map((m) => m.type));
  const freeTypes = MEAL_TYPES.filter((t) => !usedTypes.has(t));

  const updateMeal = (key: string, patch: Partial<DraftMeal>) =>
    setMeals((ms) => ms.map((m) => (m.key === key ? { ...m, ...patch } : m)));

  const addFood = (mealKey: string, food: Food) =>
    setMeals((ms) =>
      ms.map((m) =>
        m.key === mealKey
          ? {
              ...m,
              items: [
                ...m.items,
                {
                  key: nextKey(),
                  food,
                  grams: food.defaultServingG ?? 100,
                  // Adetli besinlerde varsayılan olarak orta/ilk porsiyonun 1 adedi seçilir.
                  portion: food.portions?.length
                    ? {
                        key: (food.portions[Math.floor(food.portions.length / 2)] ?? food.portions[0]!).key,
                        count: 1,
                      }
                    : null,
                },
              ],
            }
          : m,
      ),
    );

  const publish = useMutation({
    mutationFn: (input: Parameters<typeof api.publishDietPlan>[1]) => api.publishDietPlan(clientId, input),
    onSuccess: (res) => {
      qc.setQueryData(["plan", clientId], res.plan);
      navigate(`/clients/${clientId}`);
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setValidationError(null);
    const parsed = CreateDietPlanInputSchema.safeParse({
      title,
      startDate,
      ...(endDate ? { endDate } : {}),
      dailyTargets: targets,
      meals: meals.map((m) => ({
        type: m.type,
        scheduledTime: m.scheduledTime,
        targetKcal: m.targetKcal,
        items: m.items.map((i) => ({
          foodId: i.food.foodId,
          name: draftItemName(i),
          grams: effectiveGrams(i),
          ...(i.portion ? { portion: i.portion } : {}),
        })),
        ...(m.note.trim() ? { note: m.note.trim() } : {}),
      })),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
    if (!parsed.success) {
      setValidationError(new Error(parsed.error.issues.map((i) => i.message).join(" · ")));
      return;
    }
    publish.mutate(parsed.data);
  }

  if (!targets) {
    return (
      <>
        <ErrorNote error={client.error ?? active.error ?? planFoods.error} />
        <PageSkeleton />
      </>
    );
  }

  const gap = targetKcalGap(meals, targets.kcal);

  return (
    <form onSubmit={submit}>
      <PageHeader
        eyebrow={`Diyet Planı · ${client.data?.fullName ?? ""}`}
        title={mode === "edit" ? "Aktif Planı Düzenle" : "Yeni Diyet Listesi"}
        action={
          <div className="flex items-center gap-2">
            <Link
              to={`/clients/${clientId}`}
              className="inline-flex items-center justify-center rounded-xl border border-hairline bg-offwhite px-4 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-champagne hover:text-text-primary"
            >
              İptal
            </Link>
            <Button type="submit" loading={publish.isPending}>
              {mode === "edit" ? "Değişiklikleri Yayınla" : "Planı Yayınla"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {client.data && <DietaryAlertStrip client={client.data} />}
          <Card className="grid gap-4 p-6 md:grid-cols-3">
            <div className="md:col-span-3">
              <Field label="Plan başlığı">
                <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
            </div>
            <Field label="Başlangıç">
              <input
                className="input"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </Field>
            <Field label="Bitiş (isteğe bağlı)">
              <input
                className="input"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </Field>
          </Card>

          <ClinicalTargetBand
            clientId={clientId}
            onApply={(t) => {
              setTargets(
                (prev) =>
                  prev && { ...prev, kcal: t.targetKcal, protein: t.proteinG, carbs: t.carbsG, fat: t.fatG },
              );
              setMeals((ms) => rescaleMealTargets(ms, t.targetKcal));
            }}
          />

          <Card className="p-6">
            <SectionTitle>Günlük Hedefler</SectionTitle>
            <TargetsFields value={targets} onChange={setTargets} />
          </Card>

          {meals.map((meal) => {
            const t = mealTotals(meal);
            return (
              <Card key={meal.key} className="p-6">
                <div className="flex flex-wrap items-end gap-4">
                  <Field label="Öğün">
                    <select
                      className="input w-40 font-serif text-base"
                      value={meal.type}
                      onChange={(e) => updateMeal(meal.key, { type: e.target.value as MealType })}
                    >
                      {[meal.type, ...freeTypes].map((type) => (
                        <option key={type} value={type}>
                          {MEAL_TYPE_LABELS_TR[type]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Saat">
                    <div className="relative">
                      <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-gold" />
                      <input
                        className="input w-32 pl-9"
                        type="time"
                        required
                        value={meal.scheduledTime}
                        onChange={(e) => updateMeal(meal.key, { scheduledTime: e.target.value })}
                      />
                    </div>
                  </Field>
                  <Field label="Hedef (kcal)">
                    <input
                      className="input num w-28"
                      type="number"
                      min={0}
                      required
                      value={meal.targetKcal}
                      onChange={(e) => updateMeal(meal.key, { targetKcal: Number(e.target.value) })}
                    />
                  </Field>
                  <div className="ml-auto text-right">
                    <p className="num font-serif text-3xl leading-none text-text-primary">{fmtInt(t.kcal)}</p>
                    <p className="text-xs text-text-secondary">/ {fmtInt(meal.targetKcal)} kcal</p>
                    <p className="num mt-1 text-xs text-text-secondary">
                      Protein {fmt1(t.protein)} g · Karbonhidrat {fmt1(t.carbs)} g · Yağ {fmt1(t.fat)} g
                    </p>
                  </div>
                  <button
                    type="button"
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-full p-2 text-text-secondary lg:min-h-0 lg:min-w-0 transition hover:bg-bg-elevated hover:text-status-danger"
                    aria-label="Öğünü kaldır"
                    onClick={() => setMeals((ms) => ms.filter((m) => m.key !== meal.key))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 space-y-2">
                  {meal.items.map((item) => {
                    const it = mealTotals({ items: [item] });
                    const conflicts = conflictsOf(item.food);
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl border border-hairline bg-ivory/70 px-3.5 py-2.5"
                      >
                        {/* Tek satır: ad · rozet · miktar/birim · sil (×); makro satırı altta. */}
                        <div className="flex items-center gap-3">
                          <span
                            className="min-w-0 flex-1 truncate text-sm font-medium"
                            title={draftItemName(item)}
                          >
                            {draftItemName(item)}
                          </span>
                          <FoodStateBadge food={item.food} />
                          <DietaryConflictBadge conflicts={conflicts} />
                          <AmountInput
                            item={item}
                            onChange={(patch) =>
                              updateMeal(meal.key, {
                                items: meal.items.map((i) => (i.key === item.key ? { ...i, ...patch } : i)),
                              })
                            }
                          />
                          <button
                            type="button"
                            className="shrink-0 rounded-full p-1 text-text-secondary hover:text-status-danger"
                            aria-label="Besini kaldır"
                            onClick={() =>
                              updateMeal(meal.key, { items: meal.items.filter((i) => i.key !== item.key) })
                            }
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <MacroLine macros={it} className="mt-1 text-xs text-text-secondary" />
                        {conflicts.length > 0 && (
                          <p className="mt-1 text-xs text-text-secondary">
                            <span className="font-medium text-status-warning">Klinik bilgi:</span>{" "}
                            {conflicts.map((c) => c.message).join(" · ")}
                          </p>
                        )}
                      </div>
                    );
                  })}
                  <FoodSearch onSelect={(food) => addFood(meal.key, food)} conflictsOf={conflictsOf} />
                </div>
                <div className="mt-4">
                  <NoteField
                    label="Diyetisyen notu"
                    placeholder="ör. Yeşilliği bol tutun, limon sıkabilirsiniz 🍋"
                    value={meal.note}
                    onChange={(note) => updateMeal(meal.key, { note })}
                  />
                </div>
              </Card>
            );
          })}

          {freeTypes.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setMeals((ms) => [...ms, newMeal(freeTypes[0]!, 200)])}
            >
              <Plus className="h-4 w-4" /> Öğün Ekle
            </Button>
          )}

          <Card className="p-6">
            <NoteField label="Plan notları" value={notes} onChange={setNotes} multiline />
          </Card>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <Card className="space-y-5 p-6">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-accent-gold-dark">Günlük Toplam</p>
              <p className="num mt-2 font-serif text-5xl leading-none text-text-primary">
                {fmtInt(totals.kcal)}
              </p>
              <p className="text-sm text-text-secondary">/ {fmtInt(targets.kcal)} kcal</p>
            </div>
            <MacroRow label="Protein" value={totals.protein} target={targets.protein} />
            <MacroRow label="Karbonhidrat" value={totals.carbs} target={targets.carbs} />
            <MacroRow label="Yağ" value={totals.fat} target={targets.fat} />
            <div className="rounded-xl bg-bg-elevated px-4 py-3 text-xs text-text-secondary">
              Öğün hedefleri toplamı{" "}
              <span className="num font-medium text-text-primary">
                {fmtInt(meals.reduce((s, m) => s + m.targetKcal, 0))} kcal
              </span>
              {gap !== 0 && (
                <span className={gap > 0 ? "text-status-danger" : "text-status-warning"}>
                  {" "}
                  ({gap > 0 ? "+" : ""}
                  {fmtInt(gap)} kcal günlük hedefe göre)
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-text-secondary">
              <strong className="font-medium text-accent-gold-dark">Çiğ</strong> rozetli besinlerin değerleri
              pişmemiş 100 g içindir; danışan gramajı pişirmeden önce tartar.
            </p>
            {skippedFreeItems > 0 && (
              <p className="rounded-xl bg-status-warning/10 px-3 py-2 text-xs text-status-warning">
                Katalogda olmayan {skippedFreeItems} serbest metin kalemi editöre yüklenemedi; yayınlarsanız
                yeni sürümde yer almaz.
              </p>
            )}
            <ErrorNote error={validationError ?? publish.error} />
          </Card>
        </aside>
      </div>
    </form>
  );
}
