import {
  FOOD_CATEGORIES,
  FOOD_CATEGORY_LABELS_TR,
  type AdminCreateFoodInput,
  type Food,
  type FoodCategory,
} from "@nutfeat/shared";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Card, ErrorNote, Field, PageHeader } from "../../components/ui";
import { useApi } from "../../lib/auth";
import { fmt1, fmtInt } from "../../lib/format";

type MacroForm = {
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  serving: string;
};

const toNum = (v: string) => Number(v.replace(",", "."));
const macroForm = (f?: Food): MacroForm => ({
  kcal: f ? String(f.per100g.kcal) : "",
  protein: f ? String(f.per100g.protein) : "",
  carbs: f ? String(f.per100g.carbs) : "",
  fat: f ? String(f.per100g.fat) : "",
  fiber: f?.per100g.fiber !== undefined ? String(f.per100g.fiber) : "",
  serving: f?.defaultServingG !== undefined ? String(f.defaultServingG) : "",
});
const per100g = (m: MacroForm) => ({
  kcal: toNum(m.kcal),
  protein: toNum(m.protein),
  carbs: toNum(m.carbs),
  fat: toNum(m.fat),
  ...(m.fiber.trim() ? { fiber: toNum(m.fiber) } : {}),
});

function MacroFields({
  value,
  onChange,
  unit,
}: {
  value: MacroForm;
  onChange: (m: MacroForm) => void;
  unit: string;
}) {
  const f = (k: keyof MacroForm, label: string, required = true) => (
    <Field label={label}>
      <input
        className="input"
        type="number"
        step="0.1"
        min={0}
        required={required}
        value={value[k]}
        onChange={(e) => onChange({ ...value, [k]: e.target.value })}
      />
    </Field>
  );
  return (
    <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
      {f("kcal", `Kalori / 100 ${unit}`)}
      {f("protein", "Protein (g)")}
      {f("carbs", "Karbonhidrat (g)")}
      {f("fat", "Yağ (g)")}
      {f("fiber", "Lif (g)", false)}
      {f("serving", `Varsayılan porsiyon (${unit})`, false)}
    </div>
  );
}

function FoodRow({ food }: { food: Food }) {
  const api = useApi();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [m, setM] = useState(macroForm(food));
  const unit = food.measure === "ml" ? "ml" : "g";
  const update = useMutation({
    mutationFn: (input: Parameters<typeof api.adminUpdateFood>[1]) => api.adminUpdateFood(food.foodId, input),
    onSuccess: () => {
      setEditing(false);
      void qc.invalidateQueries({ queryKey: ["admin", "foods"] });
    },
  });
  const inactive = food.active === false;
  return (
    <>
      <tr className={`border-t border-hairline ${inactive ? "opacity-55" : ""}`}>
        <td className="px-4 py-3">
          <p className="font-medium text-text-primary">{food.displayLabel}</p>
          <p className="text-xs text-text-secondary">
            {FOOD_CATEGORY_LABELS_TR[food.category]} · {food.foodId}
          </p>
        </td>
        <td className="num py-3 text-text-primary">
          {fmtInt(food.per100g.kcal)} <span className="text-xs text-text-secondary">/100 {unit}</span>
        </td>
        <td className="num py-3 text-text-secondary">
          P {fmt1(food.per100g.protein)} · K {fmt1(food.per100g.carbs)} · Y {fmt1(food.per100g.fat)}
        </td>
        <td className="py-3 text-text-secondary">
          {food.portions?.length
            ? food.portions.map((p) => p.label).join(", ")
            : food.defaultServingG
              ? `${fmtInt(food.defaultServingG)} ${unit}`
              : "—"}
        </td>
        <td className="py-3 pr-4 text-right">
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              className="px-2.5"
              onClick={() => setEditing((v) => !v)}
              aria-label="Düzenle"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              loading={update.isPending && !editing}
              onClick={() => update.mutate({ active: inactive })}
            >
              {inactive ? "Aktif Et" : "Pasife Al"}
            </Button>
          </div>
        </td>
      </tr>
      {editing && (
        <tr>
          <td colSpan={5} className="bg-bg-surface px-4 py-4">
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                update.mutate({
                  per100g: per100g(m),
                  defaultServingG: m.serving.trim() ? toNum(m.serving) : null,
                });
              }}
            >
              <MacroFields value={m} onChange={setM} unit={unit} />
              <ErrorNote error={update.error} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                  Vazgeç
                </Button>
                <Button type="submit" loading={update.isPending}>
                  Değerleri Kaydet
                </Button>
              </div>
            </form>
          </td>
        </tr>
      )}
    </>
  );
}

/** Besin kataloğu yönetimi: global kataloğa ekleme, makro/porsiyon düzenleme ve pasife alma. */
export function AdminFoodsPage() {
  const api = useApi();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<FoodCategory>("OTHER");
  const [measure, setMeasure] = useState<"g" | "ml">("g");
  const [weightState, setWeightState] = useState<"RAW" | "COOKED">("RAW");
  const [macros, setMacros] = useState<MacroForm>(macroForm());

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const foods = useInfiniteQuery({
    queryKey: ["admin", "foods", debounced],
    queryFn: ({ pageParam }) =>
      api.adminFoods(debounced.length >= 2 ? { q: debounced } : pageParam ? { cursor: pageParam } : {}),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const create = useMutation({
    mutationFn: (input: AdminCreateFoodInput) => api.adminCreateFood(input),
    onSuccess: (food) => {
      setOpen(false);
      setName("");
      setMacros(macroForm());
      setQ(food.name);
      void qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate({
      name: name.trim(),
      category,
      weightState,
      per100g: per100g(macros),
      ...(macros.serving.trim() ? { defaultServingG: toNum(macros.serving) } : {}),
      ...(measure === "ml" ? { measure: "ml" as const } : {}),
    });
  };
  const items = foods.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Besin Kataloğu Yönetimi"
        title="Global Katalog"
        action={
          <Button onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Yeni Besin
          </Button>
        }
      />
      {open && (
        <Card className="mb-6 p-6">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="Besin adı *">
                <input
                  className="input"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Kategori">
                <select
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FoodCategory)}
                >
                  {FOOD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {FOOD_CATEGORY_LABELS_TR[c]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ölçü birimi" hint="İçecek ve çorbalar ml ile girilir.">
                <select
                  className="input"
                  value={measure}
                  onChange={(e) => setMeasure(e.target.value as "g" | "ml")}
                >
                  <option value="g">Gram (g)</option>
                  <option value="ml">Mililitre (ml)</option>
                </select>
              </Field>
              <Field label="Değerler">
                <select
                  className="input"
                  value={weightState}
                  onChange={(e) => setWeightState(e.target.value as "RAW" | "COOKED")}
                >
                  <option value="RAW">Çiğ / hazır hâli</option>
                  <option value="COOKED">Pişmiş hâli</option>
                </select>
              </Field>
            </div>
            <MacroFields value={macros} onChange={setMacros} unit={measure} />
            <ErrorNote error={create.error} />
            <div className="flex justify-end">
              <Button type="submit" loading={create.isPending}>
                Kataloğa Ekle
              </Button>
            </div>
          </form>
        </Card>
      )}
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
        <input
          className="input pl-10"
          placeholder="Katalogda ara (örn. çiğ köfte, ayran)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <ErrorNote error={foods.error} />
      <Card className="overflow-x-auto p-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-text-secondary">
              <th className="px-4 py-3 font-medium">Besin</th>
              <th className="py-3 font-medium">Kalori</th>
              <th className="py-3 font-medium">Makrolar</th>
              <th className="py-3 font-medium">Porsiyon</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((f) => (
              <FoodRow key={`${f.foodId}-${f.active}-${f.per100g.kcal}-${f.defaultServingG}`} food={f} />
            ))}
          </tbody>
        </table>
        {foods.isLoading && <p className="p-4 text-sm text-text-secondary">Yükleniyor…</p>}
        {!foods.isLoading && items.length === 0 && (
          <p className="p-4 text-sm text-text-secondary">Sonuç bulunamadı.</p>
        )}
      </Card>
      {foods.hasNextPage && debounced.length < 2 && (
        <div className="mt-4 flex justify-center">
          <Button
            variant="secondary"
            loading={foods.isFetchingNextPage}
            onClick={() => void foods.fetchNextPage()}
          >
            Daha Fazla Göster
          </Button>
        </div>
      )}
    </>
  );
}
