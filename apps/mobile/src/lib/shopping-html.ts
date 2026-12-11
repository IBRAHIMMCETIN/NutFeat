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

/** PDF antetindeki diyetisyen (white-label) bilgisi; logo gömülü data URL olarak verilir. */
export interface PdfDietitian {
  name: string;
  title?: string | null;
  clinicName?: string | null;
  /** `data:image/...` — uzak URL verilmez (yazdırma anında yüklenmeyebilir, kırık görsel çıkar). */
  logoDataUrl?: string | null;
}

/**
 * Diyetisyen logosunu indirip HTML'e gömülebilir data URL'e çevirir. Hata olursa `null`:
 * antet yalnızca ad/unvan tipografisiyle basılır.
 */
export async function fetchLogoDataUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(
          typeof reader.result === "string" && reader.result.startsWith("data:image/") ? reader.result : null,
        );
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Diyetisyen antet bloğu: logo (≤60 px, oran korunur) + klinik/diyetisyen adı ve unvan. */
function dietitianHeader(d: PdfDietitian | null | undefined): string {
  if (!d) return "";
  const logo = d.logoDataUrl?.startsWith("data:image/") ? d.logoDataUrl : null;
  const primary = d.clinicName || d.name;
  const who = (d.clinicName ? [d.name, d.title] : [d.title]).filter(Boolean).join(" · ");
  return `<div class="dietitian${logo ? "" : " text-only"}">${
    logo ? `<img class="clinic-logo" src="${esc(logo)}" alt="" />` : ""
  }<div><div class="dt-name">${esc(primary)}</div>${who ? `<div class="dt-who">${esc(who)}</div>` : ""}</div></div>`;
}

/**
 * Alışveriş listesinin yazdırılabilir HTML'i (expo-print → PDF). White-label: antette diyetisyenin
 * logosu ve adı öne çıkar, NutFeat yalnızca footer'da küçük "Powered by NutFeat" imzasıdır.
 */
export function shoppingListHtml(input: {
  list: ShoppingList;
  clientName: string;
  planTitle: string;
  dietitian?: PdfDietitian | null;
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
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1px solid #C5A87C; box-shadow: 0 2.5px 0 -2px #EAE0D2; padding-bottom: 10px; margin-bottom: 14px; }
  .dietitian { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .clinic-logo { max-height: 60px; max-width: 180px; width: auto; height: auto; object-fit: contain; flex: none; }
  .dt-name { font-weight: 700; font-size: 15px; color: #2B241E; }
  .dt-who { color: #6B6056; font-size: 10px; margin-top: 2px; }
  .text-only .dt-name { font-family: Georgia, "Times New Roman", serif; font-size: 20px; letter-spacing: 0.4px; }
  .text-only .dt-who { color: #9C7A47; letter-spacing: 1px; text-transform: uppercase; font-size: 9px; }
  .doc-type { color: #9C7A47; font-size: 9px; letter-spacing: 1.5px; text-transform: uppercase; white-space: nowrap; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-weight: 400; font-size: 24px; margin: 0 0 4px; }
  .meta { color: #6B6056; }
  h2 { color: #9C7A47; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; margin: 16px 0 4px; }
  section { break-inside: avoid; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 5px 4px; border-bottom: 0.5px solid #EAE0D2; }
  td.box { width: 14px; } td.box::before { content: ""; display: inline-block; width: 9px; height: 9px; border: 1px solid #C5A87C; border-radius: 2px; }
  td.amt { text-align: right; font-weight: 600; white-space: nowrap; }
  footer { margin-top: 28px; padding-top: 6px; border-top: 0.5px solid #EAE0D2; display: flex; align-items: center; gap: 5px; color: #6B6056; font-size: 8px; letter-spacing: 0.5px; }
  footer .mark { height: 16px; width: 16px; opacity: 0.55; }
  footer span { opacity: 0.8; }
</style></head>
<body>
<header>
  ${dietitianHeader(input.dietitian)}
  <div class="doc-type">Haftalık Alışveriş Listesi</div>
</header>
<h1>Haftalık Alışveriş Listesi</h1>
<div class="meta">${esc(input.clientName)} · ${esc(planTitleWithoutClient(input.planTitle, input.clientName))} · ${input.list.days} günlük toplam</div>
${groups || '<p class="meta">Planda listelenecek besin yok.</p>'}
<footer><img class="mark" src="${NUTFEAT_MARK_PNG_DATA_URL}" alt="" /><span>Powered by NutFeat</span></footer>
</body></html>`;
}
