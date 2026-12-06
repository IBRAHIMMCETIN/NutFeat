import {
  formatShoppingItemAmount,
  planTitleWithoutClient,
  stripEmoji,
  type ShoppingList,
} from "@nutfeat/shared";
import { NUTFEAT_MARK_PNG_DATA_URL } from "./brand-logo";

/** HTML kaçışı + emoji temizliği (PDF fontunda `⊠` kutucuğu basılmasın). */
const esc = (s: string) =>
  stripEmoji(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Alışveriş listesinin yazdırılabilir HTML'i (expo-print → PDF). Soft & Luxury renkleri,
 * sistem fontlarıyla Türkçe karakterler sorunsuz basılır.
 */
export function shoppingListHtml(input: {
  list: ShoppingList;
  clientName: string;
  planTitle: string;
  dietitianName?: string | null;
}): string {
  const groups = input.list.groups
    .map(
      (g) => `<section>
  <h2>${esc(g.label)}</h2>
  <table>${g.items
    .map(
      (i) =>
        `<tr><td class="box"></td><td>${esc(i.name)}</td><td class="amt">${esc(formatShoppingItemAmount(i))}</td></tr>`,
    )
    .join("")}</table>
</section>`,
    )
    .join("\n");
  return `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Haftalık Alışveriş Listesi</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body { font-family: -apple-system, "Helvetica Neue", Roboto, Arial, sans-serif; color: #2B241E; font-size: 12px; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1px solid #C5A87C; padding-bottom: 8px; margin-bottom: 14px; }
  .head { display: flex; align-items: center; gap: 12px; }
  .mark { width: 44px; height: 44px; flex: none; }
  .brand { color: #9C7A47; font-weight: 700; font-size: 16px; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-weight: 400; font-size: 24px; margin: 0 0 4px; }
  .meta { color: #6B6056; }
  h2 { color: #9C7A47; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; margin: 16px 0 4px; }
  section { break-inside: avoid; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 5px 4px; border-bottom: 0.5px solid #EAE0D2; }
  td.box { width: 14px; } td.box::before { content: ""; display: inline-block; width: 9px; height: 9px; border: 1px solid #C5A87C; border-radius: 2px; }
  td.amt { text-align: right; font-weight: 600; white-space: nowrap; }
  footer { margin-top: 24px; color: #6B6056; font-size: 9px; }
</style></head>
<body>
<header>
  <div class="head"><img class="mark" src="${NUTFEAT_MARK_PNG_DATA_URL}" alt="NutFeat" />
  <div><h1>Haftalık Alışveriş Listesi</h1>
  <div class="meta">${esc(input.clientName)} · ${esc(planTitleWithoutClient(input.planTitle, input.clientName))} · ${input.list.days} günlük toplam</div></div></div>
  <div class="brand">NutFeat</div>
</header>
${groups || '<p class="meta">Planda listelenecek besin yok.</p>'}
<footer>${input.dietitianName ? `${esc(input.dietitianName)} · ` : ""}NutFeat · Beslenme, Dönüşüm &amp; Başarı</footer>
</body></html>`;
}
