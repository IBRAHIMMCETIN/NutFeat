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
