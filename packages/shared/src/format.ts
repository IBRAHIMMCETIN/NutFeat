/** Kullanıcıya gösterilen sayı biçimleri (tr-TR: ondalık virgül). Web ve mobil ortak kullanır. */
const nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatKcal = (n: number) => `${nf0.format(n)} kcal`;
export const formatGrams1 = (n: number) => `${nf1.format(n)} g`;

/** "472 kcal · Protein 25,0 g · Karbonhidrat 59,5 g · Yağ 15,5 g" */
export function formatMacroLine(m: { kcal: number; protein: number; carbs: number; fat: number }): string {
  return [
    formatKcal(m.kcal),
    `Protein ${formatGrams1(m.protein)}`,
    `Karbonhidrat ${formatGrams1(m.carbs)}`,
    `Yağ ${formatGrams1(m.fat)}`,
  ].join(" · ");
}

const EMOJI_CHAR = String.raw`(?:(?![©®™])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}])`;
/** Emoji dizisi ve çevresindeki boşluklar; yalnızca emojinin bıraktığı boşluk sadeleştirilir. */
// Tek tek kod noktalarını (ZWJ, varyasyon seçici, ten tonu) bilinçli olarak eşler.
// eslint-disable-next-line no-misleading-character-class
const EMOJI_RUN = new RegExp(String.raw`([ \t]*)${EMOJI_CHAR}+(?:[ \t]*${EMOJI_CHAR}+)*([ \t]*)`, "gu");

/**
 * PDF fontlarında (Roboto) karşılığı olmayan emoji/pictograph karakterlerini temizler; aksi halde
 * `notdef` kutucukları (⊠) basılır. Türkçe harfler, ©/®/™, noktalama ve metnin kendi boşlukları
 * korunur; emojinin bıraktığı boşluk tek boşluğa indirilir.
 */
export function stripEmoji(text: string): string {
  return text.replace(EMOJI_RUN, (_m, before: string, after: string, offset: number, whole: string) => {
    const end = offset + _m.length;
    const atStart = offset === 0 || whole[offset - 1] === "\n";
    const atEnd = end === whole.length || whole[end] === "\n" || /[.,;:!?)]/u.test(whole[end] ?? "");
    if (atStart || atEnd) return "";
    return before || after ? " " : "";
  });
}

const PLAN_SUFFIX = " — Beslenme Planı";

/**
 * Plan başlığının görünen hali: eski taslaklarda ad yalnızca ilk kelimeden alındığı için
 * "Danışan 1" → "Danışan — Beslenme Planı" gibi eksik başlıklar oluşabiliyor. Başlık
 * "<ad> — Beslenme Planı" kalıbındaysa ve <ad> danışanın tam adının başıysa tam ad kullanılır.
 */
export function planDisplayTitle(title: string, clientName: string): string {
  const t = title.trim();
  const name = clientName.trim();
  if (!name || !t.endsWith(PLAN_SUFFIX)) return t;
  const prefix = t.slice(0, -PLAN_SUFFIX.length).trim();
  if (prefix === name) return t;
  const lower = (s: string) => s.toLocaleLowerCase("tr-TR");
  if (!prefix || lower(name).startsWith(`${lower(prefix)} `)) return `${name}${PLAN_SUFFIX}`;
  return t;
}

/** Danışan adı ayrıca gösterilirken başlıktaki ad önekini atar: "Ali Demir — Beslenme Planı" → "Beslenme Planı". */
export function planTitleWithoutClient(title: string, clientName: string): string {
  const t = planDisplayTitle(title, clientName);
  const name = clientName.trim();
  if (name && t.startsWith(`${name} — `)) return t.slice(name.length + 3).trim() || t;
  return t;
}
