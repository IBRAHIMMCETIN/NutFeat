/**
 * Markalı PDF çıktıları (diyet listesi & haftalık alışveriş listesi).
 * Belge tanımları saf fonksiyonlardır (test edilir); pdfmake + Roboto (Türkçe karakter destekli)
 * yalnızca indirme anında dinamik import ile yüklenir, ana pakete eklenmez.
 */
import {
  MEAL_TYPE_LABELS_TR,
  formatShoppingItemAmount,
  measureLabel,
  nameHasPortion,
  planDisplayTitle,
  planTitleWithoutClient,
  stripEmoji,
  type DietPlan,
  type PlannedMealItem,
  type ShoppingList,
} from "@nutfeat/shared";
import { fmt1, fmtInt } from "./format";

export interface PdfBranding {
  dietitianName: string;
  dietitianTitle?: string | null;
  clinicName?: string | null;
}

/** pdfmake `images` sözlüğünde marka amblemi anahtarı; görsel `downloadPdf` anında gömülür. */
export const PDF_LOGO_IMAGE = "nutfeatMark";

const C = {
  gold: "#9C7A47",
  goldLight: "#C5A87C",
  text: "#2B241E",
  muted: "#6B6056",
  surface: "#FAF6F0",
  elevated: "#F4EDE2",
  border: "#EAE0D2",
} as const;

type Node = Record<string, unknown> | string | Node[];

const dateTr = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${iso}T12:00:00`),
  );

/** Dosya adı için güvenli parça: "Ali Demir" → "ali-demir". */
export function fileSlug(s: string): string {
  return (
    s
      .toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "danisan"
  );
}

/**
 * PDF metin düğümlerindeki tüm dizeleri emoji/pictograph karakterlerinden arındırır (Roboto'da
 * karşılığı olmayan karakterler `⊠` kutucuğu olarak basılır). Fonksiyonlar (layout) olduğu gibi kalır.
 */
export function sanitizePdfNode<T>(node: T): T {
  if (typeof node === "string") return stripEmoji(node) as T;
  if (Array.isArray(node)) return node.map((n) => sanitizePdfNode(n)) as T;
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) out[k] = typeof v === "function" ? v : sanitizePdfNode(v);
    return out as T;
  }
  return node;
}

const cleanBranding = (b: PdfBranding): PdfBranding => ({
  dietitianName: stripEmoji(b.dietitianName),
  dietitianTitle: b.dietitianTitle ? stripEmoji(b.dietitianTitle) : b.dietitianTitle,
  clinicName: b.clinicName ? stripEmoji(b.clinicName) : b.clinicName,
});

/**
 * Plan kaleminin miktar metni: "100 g", "200 ml" veya "2 Adet (L) · 100 g". Besin adı zaten
 * adet bilgisi taşıyorsa ("1 Adet Muz (Orta)") tekrar yazılmaz, yalnızca net gramaj gösterilir.
 */
export function plannedItemAmount(item: PlannedMealItem): string {
  const base = `${fmtInt(item.grams)} ${measureLabel(item)}`;
  const p = item.portion;
  if (nameHasPortion(item.name)) return base;
  if (p && "unit" in p) return `${fmt1(p.count)} ${p.unit}${p.short ? ` (${p.short})` : ""} · ${base}`;
  return base;
}

function chrome(rawBranding: PdfBranding, subtitle: string) {
  const branding = cleanBranding(rawBranding);
  const who = (
    branding.clinicName ? [branding.dietitianName, branding.dietitianTitle] : [branding.dietitianTitle]
  )
    .filter(Boolean)
    .join(" · ");
  return {
    pageSize: "A4",
    pageMargins: [40, 92, 40, 54],
    header: () => ({
      margin: [40, 28, 40, 0],
      stack: [
        {
          columns: [
            { image: PDF_LOGO_IMAGE, width: 34, height: 34, margin: [0, -6, 0, 0] },
            {
              width: "*",
              margin: [10, 0, 0, 0],
              stack: [
                {
                  text: branding.clinicName || branding.dietitianName,
                  fontSize: 15,
                  bold: true,
                  color: C.text,
                },
                { text: who, fontSize: 9, color: C.muted, margin: [0, 2, 0, 0] },
              ],
            },
            {
              width: "auto",
              stack: [
                { text: "NutFeat", fontSize: 13, bold: true, color: C.gold, alignment: "right" },
                { text: subtitle, fontSize: 8, color: C.muted, alignment: "right" },
              ],
            },
          ],
        },
        {
          canvas: [{ type: "line", x1: 0, y1: 8, x2: 515, y2: 8, lineWidth: 1, lineColor: C.goldLight }],
        },
      ],
    }),
    footer: (current: number, total: number) => ({
      margin: [40, 16, 40, 0],
      columns: [
        { text: "NutFeat · Beslenme, Dönüşüm & Başarı", fontSize: 8, color: C.muted },
        { text: `${current} / ${total}`, fontSize: 8, color: C.muted, alignment: "right" },
      ],
    }),
    defaultStyle: { font: "Roboto", fontSize: 10, color: C.text, lineHeight: 1.15 },
    styles: {
      title: { fontSize: 20, bold: true, color: C.text, margin: [0, 0, 0, 6] },
      label: { fontSize: 8, color: C.muted, characterSpacing: 0.6 },
      mealHead: { fontSize: 11, bold: true, color: C.gold },
      th: { fontSize: 8, bold: true, color: C.muted },
    },
  };
}

const softTable = {
  hLineWidth: (i: number, node: { table: { body: unknown[] } }): number =>
    i === 0 || i === node.table.body.length ? 0 : 0.5,
  vLineWidth: (): number => 0,
  hLineColor: (): string => C.border,
  paddingLeft: (): number => 6,
  paddingRight: (): number => 6,
  paddingTop: (): number => 4,
  paddingBottom: (): number => 4,
};

export function dietPlanDocDefinition(input: {
  plan: DietPlan;
  clientName: string;
  branding: PdfBranding;
  generatedAt?: Date;
}) {
  const { plan, clientName, branding } = input;
  const title = planDisplayTitle(plan.title, clientName);
  const t = plan.dailyTargets;
  const targetCells: [string, string][] = [
    ["KALORİ", `${fmtInt(t.kcal)} kcal`],
    ["PROTEİN", `${fmt1(t.protein)} g`],
    ["KARBONHİDRAT", `${fmt1(t.carbs)} g`],
    ["YAĞ", `${fmt1(t.fat)} g`],
    ["SU", `${fmt1(t.waterMl / 1000)} L`],
  ];

  const meals: Node[] = plan.meals.map((meal) => {
    const label = MEAL_TYPE_LABELS_TR[meal.type];
    const body: Node[] = [
      [
        { text: "BESİN", style: "th" },
        { text: "MİKTAR", style: "th" },
        { text: "NOT / ALTERNATİF", style: "th" },
      ],
      ...meal.items.map((item) => [
        { text: item.name },
        { text: plannedItemAmount(item), noWrap: false },
        { text: item.note ?? "—", italics: !!item.note, color: item.note ? C.text : C.muted, fontSize: 9 },
      ]),
    ];
    if (meal.items.length === 0) body.push([{ text: "Serbest öğün", colSpan: 3, color: C.muted }, {}, {}]);
    const totals = meal.totals
      ? `${fmtInt(meal.totals.kcal)} kcal · P ${fmt1(meal.totals.protein)} g · K ${fmt1(meal.totals.carbs)} g · Y ${fmt1(meal.totals.fat)} g`
      : "";
    return {
      unbreakable: meal.items.length <= 12,
      margin: [0, 10, 0, 0],
      stack: [
        {
          table: {
            widths: ["*", "auto"],
            body: [
              [
                { text: `${meal.scheduledTime}  ·  ${label}`, style: "mealHead" },
                {
                  text: `Hedef ${fmtInt(meal.targetKcal)} kcal`,
                  fontSize: 9,
                  color: C.gold,
                  alignment: "right",
                },
              ],
            ],
          },
          layout: {
            fillColor: (): string => C.elevated,
            hLineWidth: (): number => 0,
            vLineWidth: (): number => 0,
            paddingLeft: (): number => 8,
            paddingRight: (): number => 8,
            paddingTop: (): number => 6,
            paddingBottom: (): number => 6,
          },
        },
        { table: { headerRows: 1, widths: ["*", 110, 150], body }, layout: softTable },
        ...(totals ? [{ text: totals, fontSize: 8, color: C.muted, margin: [6, 3, 0, 0] }] : []),
        ...(meal.note
          ? [
              {
                text: `Diyetisyen notu: ${meal.note}`,
                fontSize: 9,
                italics: true,
                color: C.gold,
                margin: [6, 3, 0, 0],
              },
            ]
          : []),
      ],
    };
  });

  const generated = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(
    input.generatedAt ?? new Date(),
  );
  return {
    ...chrome(branding, "Kişisel Diyet Listesi"),
    info: sanitizePdfNode({
      title: title.startsWith(clientName) ? title : `${clientName} — ${title}`,
      author: branding.dietitianName,
      creator: "NutFeat",
    }),
    content: sanitizePdfNode([
      { text: "Kişisel Diyet Listesi", style: "title" },
      {
        columns: [
          {
            stack: [
              { text: "DANIŞAN", style: "label" },
              { text: clientName, bold: true },
            ],
          },
          { stack: [{ text: "PLAN", style: "label" }, { text: title }] },
          {
            stack: [
              { text: "GEÇERLİLİK", style: "label" },
              {
                text: plan.endDate
                  ? `${dateTr(plan.startDate)} – ${dateTr(plan.endDate)}`
                  : `${dateTr(plan.startDate)} itibarıyla`,
              },
            ],
          },
        ],
        columnGap: 12,
        margin: [0, 4, 0, 12],
      },
      {
        table: {
          widths: ["*", "*", "*", "*", "*"],
          body: [
            targetCells.map(([label]) => ({ text: label, style: "label", alignment: "center" })),
            targetCells.map(([, value]) => ({ text: value, bold: true, alignment: "center", color: C.gold })),
          ],
        },
        layout: {
          fillColor: (): string => C.surface,
          hLineWidth: (): number => 0,
          vLineWidth: (): number => 0,
          paddingTop: (): number => 5,
          paddingBottom: (): number => 5,
        },
      },
      ...meals,
      ...(plan.notes
        ? [
            { text: "Genel Notlar", style: "mealHead", margin: [0, 16, 0, 4] },
            { text: plan.notes, fontSize: 10 },
          ]
        : []),
      { text: `Oluşturulma: ${generated}`, fontSize: 8, color: C.muted, margin: [0, 18, 0, 0] },
    ]),
  };
}

export function shoppingListDocDefinition(input: {
  list: ShoppingList;
  clientName: string;
  planTitle: string;
  branding: PdfBranding;
}) {
  const { list } = input;
  const groups: Node[] = list.groups.map((g) => ({
    unbreakable: g.items.length <= 15,
    margin: [0, 10, 0, 0],
    stack: [
      { text: g.label, style: "mealHead", margin: [0, 0, 0, 4] },
      {
        table: {
          widths: [12, "*", "auto"],
          body: g.items.map((item) => [
            {
              canvas: [
                { type: "rect", x: 0, y: 1, w: 8, h: 8, r: 1.5, lineColor: C.goldLight, lineWidth: 0.8 },
              ],
            },
            { text: item.name },
            { text: formatShoppingItemAmount(item), bold: true, alignment: "right" },
          ]),
        },
        layout: softTable,
      },
    ],
  }));
  return {
    ...chrome(input.branding, "Haftalık Alışveriş Listesi"),
    info: sanitizePdfNode({
      title: `${input.clientName} — Haftalık Alışveriş Listesi`,
      author: input.branding.dietitianName,
    }),
    content: sanitizePdfNode([
      { text: "Haftalık Alışveriş Listesi", style: "title" },
      {
        text: [
          { text: `${input.clientName}  ·  `, bold: true },
          {
            text: `${planTitleWithoutClient(input.planTitle, input.clientName)}  ·  ${list.days} günlük toplam miktarlar`,
            color: C.muted,
          },
        ],
        margin: [0, 0, 0, 6],
      },
      ...(list.groups.length ? groups : [{ text: "Planda listelenecek besin yok.", color: C.muted }]),
    ]),
  };
}

async function loadPdfMake() {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(vfs);
  return pdfMake;
}

/** Antet amblemini (`PDF_LOGO_IMAGE`) belge tanımına ekler; mevcut `images` korunur. */
export function withBrandImages<T extends object>(definition: T, logoDataUrl: string): T {
  const images = (definition as { images?: Record<string, string> }).images ?? {};
  return { ...definition, images: { [PDF_LOGO_IMAGE]: logoDataUrl, ...images } };
}

export async function downloadPdf(definition: object, fileName: string): Promise<void> {
  const [pdfMake, { NUTFEAT_MARK_PNG_DATA_URL }] = await Promise.all([loadPdfMake(), import("./brand-logo")]);
  await pdfMake.createPdf(withBrandImages(definition, NUTFEAT_MARK_PNG_DATA_URL)).download(fileName);
}
