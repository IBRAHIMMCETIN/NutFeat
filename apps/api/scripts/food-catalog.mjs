// seed/foods.tr.json → docs/FOOD_CATALOG.md (kategori bazlı besin kataloğu).
// Kullanım: pnpm --filter @nutfeat/api catalog:foods
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const foods = JSON.parse(readFileSync(new URL("../seed/foods.tr.json", import.meta.url), "utf8"));

const CATEGORY_LABELS = {
  RED_MEAT: "Kırmızı Et & Şarküteri",
  POULTRY: "Tavuk & Hindi",
  FISH_SEAFOOD: "Balık & Deniz Ürünleri",
  EGG: "Yumurta",
  LEGUME: "Baklagiller",
  GRAIN: "Tahıllar & Makarna",
  VEGETABLE: "Sebzeler",
  FRUIT: "Meyveler",
  DAIRY: "Süt & Süt Ürünleri",
  CHEESE: "Peynirler",
  NUTS_SEEDS: "Kuruyemiş & Tohumlar",
  BREAD_BAKERY: "Ekmek & Unlu Mamuller",
  FAT_OIL: "Yağlar",
  SWEETENER_SPREAD: "Tatlandırıcı & Sürülebilir",
  PROCESSED_MEAT: "İşlenmiş Et & Şarküteri",
  FAST_FOOD: "Fast-food & Sokak Lezzetleri",
  PACKAGED_SWEET: "Paketli Atıştırmalık & Pastane",
  ALCOHOL: "Alkollü İçecekler",
  CONDIMENT: "Sos & Çeşni",
  BEVERAGE: "İçecekler",
  SUPPLEMENT: "Takviye Bazlı",
  SOUP: "Çorbalar",
  MAIN_DISH: "Et, Tavuk & Balık Yemekleri",
  VEGETABLE_DISH: "Sebze, Zeytinyağlı & Baklagil Yemekleri",
  RICE_PASTA: "Pilav, Makarna & Mantı",
  PASTRY: "Börek, Pide & Hamur İşleri",
  BREAKFAST: "Kahvaltılık & Yumurta Yemekleri",
  SALAD_MEZE: "Salata & Mezeler",
  DESSERT: "Tatlı, Pastane & Dondurma",
  SPORTS_NUTRITION: "Sporcu Beslenmesi",
  OTHER: "Diğer",
};

const fmt = (n) => String(n).replace(".", ",");
const portions = (f) =>
  f.portions
    ? f.portions
        .map((p) => {
          const unit = p.unit ?? f.unit ?? "Adet";
          const amount = `${fmt(p.grams)} ${f.measure === "ml" ? "ml" : "g"}`;
          return p.short ? `${unit} · ${p.short} ${amount}` : `1 ${unit} ${amount}`;
        })
        .join(", ")
    : "—";
const state = (f) => (f.weightState === "COOKED" ? "Pişmiş" : f.requiresCooking ? "Çiğ" : "Hazır");

const lines = [
  "# NutFeat Global Besin Kataloğu",
  "",
  "> Bu dosya `apps/api/seed/foods.tr.json` dosyasından otomatik üretilir; elle düzenlemeyin.",
  "> Yeniden üretmek için: `pnpm --filter @nutfeat/api catalog:foods`",
  "",
  "**Ölçü:** İçecek ve çorbalarda değerler **100 ml** içindir (Birim sütununda ml); diğer tüm besinlerde 100 g.",
  "Pişmiş hazır yemekler (çorba, yemek, tatlı, hamur işi) tüketildiği hâliyle verilir; çiğ karşılığı olan sade pişmiş",
  "besinler (ızgara et, haşlanmış baklagil, pilav vb.) `(Pişmiş)` etiketi taşır.",
  "",
  "**Çiğ ağırlık standardı:** Pişirilerek tüketilen et, tavuk, balık, yumurta, baklagil, tahıl ve sebzelerin",
  "değerleri **çiğ (pişmemiş) 100 g** içindir ve adlarında `(Çiğ)` ibaresi bulunur. Danışan gramajı pişirmeden",
  "önce tartar. Meyve, süt ürünleri, peynir, kuruyemiş, ekmek ve yağlar tüketildiği hâliyle (**Hazır**) verilmiştir.",
  "",
  "Değerler USDA SR Legacy ve TürKomp / Türkiye ürün ortalamalarından derlenmiş referans değerlerdir; pilot",
  "öncesi diyetisyen tarafından doğrulanmalıdır. Sütunlar: 100 g başına kcal, Protein, Karbonhidrat, Yağ ve Lif (g). Adetli besinlerde porsiyon seçenekleri (Adet / Boyut) gram karşılıklarıyla verilmiştir; içeceklerde 1 ml ≈ 1 g kabul edilir ve değerler 100 ml içindir.",
  "",
  `**Toplam:** ${foods.length} besin`,
  "",
];

for (const [category, label] of Object.entries(CATEGORY_LABELS)) {
  const items = foods.filter((f) => f.category === category);
  if (items.length === 0) continue;
  lines.push(`## ${label} (${items.length})`, "");
  lines.push(
    "| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |",
  );
  lines.push("| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |");
  for (const f of items) {
    const p = f.per100g;
    lines.push(
      `| ${f.displayLabel} | ${state(f)} | ${p.kcal} | ${fmt(p.protein)} | ${fmt(p.carbs)} | ${fmt(p.fat)} | ${fmt(p.fiber ?? 0)} | ${f.defaultServingG ?? "—"} | ${portions(f)} | ${f.source} |`,
    );
  }
  lines.push("");
}

writeFileSync(`${root}docs/FOOD_CATALOG.md`, lines.join("\n"));
console.log(`docs/FOOD_CATALOG.md yazıldı (${foods.length} besin)`);
