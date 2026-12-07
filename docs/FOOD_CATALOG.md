# NutFeat Global Besin Kataloğu

> Bu dosya `apps/api/seed/foods.tr.json` dosyasından otomatik üretilir; elle düzenlemeyin.
> Yeniden üretmek için: `pnpm --filter @nutfeat/api catalog:foods`

**Ölçü:** İçecek ve çorbalarda değerler **100 ml** içindir (Birim sütununda ml); diğer tüm besinlerde 100 g.
Pişmiş hazır yemekler (çorba, yemek, tatlı, hamur işi) tüketildiği hâliyle verilir; çiğ karşılığı olan sade pişmiş
besinler (ızgara et, haşlanmış baklagil, pilav vb.) `(Pişmiş)` etiketi taşır.

**Çiğ ağırlık standardı:** Pişirilerek tüketilen et, tavuk, balık, yumurta, baklagil, tahıl ve sebzelerin
değerleri **çiğ (pişmemiş) 100 g** içindir ve adlarında `(Çiğ)` ibaresi bulunur. Danışan gramajı pişirmeden
önce tartar. Meyve, süt ürünleri, peynir, kuruyemiş, ekmek ve yağlar tüketildiği hâliyle (**Hazır**) verilmiştir.

Değerler USDA SR Legacy ve TürKomp / Türkiye ürün ortalamalarından derlenmiş referans değerlerdir; pilot
öncesi diyetisyen tarafından doğrulanmalıdır. Sütunlar: 100 g başına kcal, Protein, Karbonhidrat, Yağ ve Lif (g). Adetli besinlerde porsiyon seçenekleri (Adet / Boyut) gram karşılıklarıyla verilmiştir; içeceklerde 1 ml ≈ 1 g kabul edilir ve değerler 100 ml içindir.

**Toplam:** 1061 besin

## Kırmızı Et & Şarküteri (9)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Dana Kıyma (%20 Yağlı) (Çiğ) | Çiğ | 254 | 17,2 | 0 | 20 | 0 | 100 | — | USDA SR Legacy |
| Dana Kıyma (%10 Yağlı) (Çiğ) | Çiğ | 176 | 20 | 0 | 10 | 0 | 100 | — | USDA SR Legacy |
| Dana Kuşbaşı (Yağsız) (Çiğ) | Çiğ | 136 | 21,9 | 0 | 4,8 | 0 | 100 | — | USDA SR Legacy |
| Dana Bonfile (Çiğ) | Çiğ | 143 | 21,6 | 0 | 5,7 | 0 | 150 | — | USDA SR Legacy |
| Dana Antrikot (Çiğ) | Çiğ | 199 | 19,6 | 0 | 13 | 0 | 150 | — | USDA SR Legacy |
| Dana Ciğer (Çiğ) | Çiğ | 135 | 20,4 | 3,9 | 3,6 | 0 | 100 | — | USDA SR Legacy |
| Kuzu But (Çiğ) | Çiğ | 162 | 20,6 | 0 | 8,4 | 0 | 100 | — | USDA SR Legacy |
| Kuzu Pirzola (Çiğ) | Çiğ | 282 | 16,4 | 0 | 23,4 | 0 | 100 | — | USDA SR Legacy |
| Kuzu Kıyma (Çiğ) | Çiğ | 282 | 16,6 | 0 | 23,4 | 0 | 100 | — | USDA SR Legacy |

## Tavuk & Hindi (10)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Tavuk Göğsü (Derisiz) (Çiğ) | Çiğ | 120 | 22,5 | 0 | 2,6 | 0 | 150 | — | USDA SR Legacy |
| Tavuk Bonfile (Çiğ) | Çiğ | 114 | 23 | 0 | 1,5 | 0 | 150 | — | USDA SR Legacy |
| Tavuk But (Derisiz) (Çiğ) | Çiğ | 121 | 19,7 | 0 | 4,1 | 0 | 150 | — | USDA SR Legacy |
| Tavuk Baget (Derili) (Çiğ) | Çiğ | 161 | 18,1 | 0 | 9,2 | 0 | 150 | — | USDA SR Legacy |
| Tavuk Kanat (Derili) (Çiğ) | Çiğ | 191 | 17,5 | 0 | 12,9 | 0 | 100 | — | USDA SR Legacy |
| Tavuk Kıyma (Çiğ) | Çiğ | 143 | 17,4 | 0 | 8,1 | 0 | 100 | — | USDA SR Legacy |
| Tavuk Ciğeri (Çiğ) | Çiğ | 119 | 16,9 | 0,7 | 4,8 | 0 | 100 | — | USDA SR Legacy |
| Hindi Göğsü (Derisiz) (Çiğ) | Çiğ | 114 | 23,7 | 0 | 1,5 | 0 | 150 | — | USDA SR Legacy |
| Hindi Kıyma (Çiğ) | Çiğ | 148 | 19,7 | 0 | 8,3 | 0 | 100 | — | USDA SR Legacy |
| Hindi Füme | Hazır | 104 | 17 | 3 | 2,5 | 0 | 30 | 1 Dilim 10 g | TürKomp/TR ürün ort. |

## Balık & Deniz Ürünleri (16)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Somon (Atlantik) (Çiğ) | Çiğ | 208 | 20,4 | 0 | 13,4 | 0 | 150 | — | USDA SR Legacy |
| Levrek (Çiğ) | Çiğ | 97 | 18,4 | 0 | 2 | 0 | 150 | — | USDA SR Legacy |
| Çupra (Çiğ) | Çiğ | 96 | 19,8 | 0 | 1,9 | 0 | 150 | — | TürKomp/TR ürün ort. |
| Hamsi (Çiğ) | Çiğ | 131 | 20,4 | 0 | 4,8 | 0 | 150 | — | USDA SR Legacy |
| Uskumru (Çiğ) | Çiğ | 205 | 18,6 | 0 | 13,9 | 0 | 150 | — | USDA SR Legacy |
| Alabalık (Çiğ) | Çiğ | 141 | 19,9 | 0 | 6,2 | 0 | 150 | — | USDA SR Legacy |
| Ton Balığı (Taze) (Çiğ) | Çiğ | 144 | 23,3 | 0 | 4,9 | 0 | 150 | — | USDA SR Legacy |
| Mezgit (Çiğ) | Çiğ | 90 | 18,3 | 0 | 1,3 | 0 | 150 | — | USDA SR Legacy |
| Lüfer (Çiğ) | Çiğ | 124 | 20 | 0 | 4,2 | 0 | 150 | — | USDA SR Legacy |
| Sardalya (Taze) (Çiğ) | Çiğ | 135 | 20 | 0 | 5,5 | 0 | 150 | — | TürKomp/TR ürün ort. |
| Dil Balığı (Çiğ) | Çiğ | 70 | 12,4 | 0 | 1,9 | 0 | 150 | — | USDA SR Legacy |
| Karides (Çiğ) | Çiğ | 85 | 20,1 | 0 | 0,5 | 0 | 100 | — | USDA SR Legacy |
| Kalamar (Çiğ) | Çiğ | 92 | 15,6 | 3,1 | 1,4 | 0 | 100 | — | USDA SR Legacy |
| Midye (Çiğ) | Çiğ | 86 | 11,9 | 3,7 | 2,2 | 0 | 100 | — | USDA SR Legacy |
| Ton Balığı Konservesi (Suda, Süzülmüş) | Hazır | 116 | 25,5 | 0 | 0,8 | 0 | 80 | — | USDA SR Legacy |
| Ton Balığı Konservesi (Yağlı, Süzülmüş) | Hazır | 198 | 29,1 | 0 | 8,2 | 0 | 80 | — | USDA SR Legacy |

## Yumurta (4)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Yumurta (Bütün) (Çiğ) | Çiğ | 143 | 12,6 | 0,7 | 9,5 | 0 | 60 | Adet · M 50 g, Adet · L 60 g, Adet · XL 70 g | USDA SR Legacy |
| Yumurta Akı (Çiğ) | Çiğ | 52 | 10,9 | 0,7 | 0,2 | 0 | 33 | 1 Adet 36 g | USDA SR Legacy |
| Yumurta Sarısı (Çiğ) | Çiğ | 322 | 15,9 | 3,6 | 26,5 | 0 | 17 | 1 Adet 18 g | USDA SR Legacy |
| Yumurta (Haşlanmış, Rafadan) (Pişmiş) | Pişmiş | 150 | 12,6 | 1,1 | 10,6 | 0 | 60 | Adet · M 50 g, Adet · L 60 g, Adet · XL 70 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Baklagiller (19)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Kırmızı Mercimek (Çiğ) | Çiğ | 358 | 24 | 63 | 2,2 | 10,8 | 60 | — | USDA SR Legacy |
| Yeşil Mercimek (Çiğ) | Çiğ | 352 | 24,6 | 63,4 | 1,1 | 10,7 | 60 | — | USDA SR Legacy |
| Nohut (Çiğ) | Çiğ | 378 | 20,5 | 62,9 | 6 | 12,2 | 60 | — | USDA SR Legacy |
| Kuru Fasulye (Çiğ) | Çiğ | 333 | 23,6 | 60,3 | 0,8 | 15,2 | 60 | — | USDA SR Legacy |
| Barbunya (Kuru) (Çiğ) | Çiğ | 335 | 23 | 60 | 1,2 | 24,7 | 60 | — | USDA SR Legacy |
| Börülce (Kuru) (Çiğ) | Çiğ | 336 | 23,5 | 60 | 1,3 | 10,6 | 60 | — | USDA SR Legacy |
| Bakla (Kuru) (Çiğ) | Çiğ | 341 | 26,1 | 58,3 | 1,5 | 25 | 60 | — | USDA SR Legacy |
| Kuru Bezelye (Çiğ) | Çiğ | 341 | 24,6 | 60,4 | 1,2 | 25,5 | 60 | — | USDA SR Legacy |
| Maş Fasulyesi (Çiğ) | Çiğ | 347 | 23,9 | 62,6 | 1,2 | 16,3 | 60 | — | USDA SR Legacy |
| Soya Fasulyesi (Çiğ) | Çiğ | 446 | 36,5 | 30,2 | 19,9 | 9,3 | 60 | — | USDA SR Legacy |
| Beluga Mercimek (Çiğ) | Çiğ | 332 | 25 | 60 | 1,5 | 11 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Sarı Mercimek (Çiğ) | Çiğ | 334 | 24 | 61 | 1,6 | 10 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Edamame (Haşlanmış) (Pişmiş) | Pişmiş | 120 | 11,9 | 8,9 | 5,2 | 5,2 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Maş Fasulyesi (Haşlanmış) (Pişmiş) | Pişmiş | 93 | 7 | 19,2 | 0,4 | 7,6 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Nohut (Haşlanmış) (Pişmiş) | Pişmiş | 153 | 8,9 | 27,4 | 2,6 | 7,6 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuru Fasulye (Haşlanmış) (Pişmiş) | Pişmiş | 118 | 8,7 | 22,8 | 0,5 | 6,4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yeşil Mercimek (Haşlanmış) (Pişmiş) | Pişmiş | 104 | 9 | 20 | 0,4 | 7,9 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kırmızı Mercimek (Haşlanmış) (Pişmiş) | Pişmiş | 114 | 9 | 20 | 0,4 | 3 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Barbunya (Haşlanmış) (Pişmiş) | Pişmiş | 122 | 9,1 | 23,5 | 0,5 | 6,4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Tahıllar & Makarna (30)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Pirinç (Baldo) (Çiğ) | Çiğ | 360 | 6,6 | 79,3 | 0,6 | 1 | 60 | — | USDA SR Legacy |
| Basmati Pirinç (Çiğ) | Çiğ | 349 | 8,1 | 77,1 | 0,6 | 1,3 | 60 | — | USDA SR Legacy |
| Esmer Pirinç (Çiğ) | Çiğ | 367 | 7,5 | 76,2 | 3,2 | 3,4 | 60 | — | USDA SR Legacy |
| Bulgur (Pilavlık) (Çiğ) | Çiğ | 342 | 12,3 | 75,9 | 1,3 | 12,5 | 60 | — | USDA SR Legacy |
| Bulgur (Köftelik) (Çiğ) | Çiğ | 342 | 12,3 | 75,9 | 1,3 | 12,5 | 60 | — | USDA SR Legacy |
| Yulaf Ezmesi (Çiğ) | Çiğ | 389 | 16,9 | 66,3 | 6,9 | 10,6 | 40 | — | USDA SR Legacy |
| Yulaf Kepeği (Çiğ) | Çiğ | 246 | 17,3 | 66,2 | 7 | 15,4 | 30 | — | USDA SR Legacy |
| Makarna (Durum Buğdayı) (Çiğ) | Çiğ | 371 | 13 | 74,7 | 1,5 | 3,2 | 80 | — | USDA SR Legacy |
| Tam Buğday Makarna (Çiğ) | Çiğ | 352 | 13,9 | 75 | 2,5 | 9,2 | 80 | — | USDA SR Legacy |
| Erişte (Çiğ) | Çiğ | 384 | 14,2 | 71,3 | 4,4 | 3,3 | 80 | — | USDA SR Legacy |
| Şehriye (Arpa/Tel) (Çiğ) | Çiğ | 371 | 13 | 74,7 | 1,5 | 3,2 | 40 | — | USDA SR Legacy |
| Kinoa (Çiğ) | Çiğ | 368 | 14,1 | 64,2 | 6,1 | 7 | 60 | — | USDA SR Legacy |
| Karabuğday (Çiğ) | Çiğ | 343 | 13,3 | 71,5 | 3,4 | 10 | 60 | — | USDA SR Legacy |
| Kuskus (Çiğ) | Çiğ | 376 | 12,8 | 77,4 | 0,6 | 5 | 60 | — | USDA SR Legacy |
| Firik (Çiğ) | Çiğ | 352 | 12,5 | 72 | 2,7 | 12 | 60 | — | TürKomp/TR ürün ort. |
| Arpa (Kabuklu) (Çiğ) | Çiğ | 354 | 12,5 | 73,5 | 2,3 | 17,3 | 60 | — | USDA SR Legacy |
| İrmik (Çiğ) | Çiğ | 360 | 12,7 | 72,8 | 1,1 | 3,9 | 30 | — | USDA SR Legacy |
| Buğday Unu (Beyaz) (Çiğ) | Çiğ | 364 | 10,3 | 76,3 | 1 | 2,7 | 30 | — | USDA SR Legacy |
| Tam Buğday Unu (Çiğ) | Çiğ | 340 | 13,2 | 72 | 2,5 | 10,7 | 30 | — | USDA SR Legacy |
| Mısır Unu (Çiğ) | Çiğ | 361 | 6,9 | 76,9 | 3,9 | 7,3 | 30 | — | USDA SR Legacy |
| Pirinç Unu (Çiğ) | Çiğ | 366 | 6 | 80,1 | 1,4 | 2,4 | 30 | — | USDA SR Legacy |
| Karabuğday Unu (Çiğ) | Çiğ | 335 | 12,6 | 70,6 | 3,1 | 10 | 30 | — | USDA SR Legacy |
| Pirinç (Haşlanmış, Yağsız) (Pişmiş) | Pişmiş | 125 | 2,7 | 28 | 0,3 | 0,4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bulgur (Haşlanmış, Yağsız) (Pişmiş) | Pişmiş | 80 | 3,1 | 18,6 | 0,2 | 4,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karabuğday (Haşlanmış, Greçka) (Pişmiş) | Pişmiş | 94 | 3,4 | 20 | 0,6 | 2,7 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kinoa (Haşlanmış) (Pişmiş) | Pişmiş | 114 | 4,4 | 21,3 | 1,9 | 2,8 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makarna (Haşlanmış, Sade) (Pişmiş) | Pişmiş | 152 | 5,8 | 31 | 0,9 | 1,8 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tam Buğday Makarna (Haşlanmış) (Pişmiş) | Pişmiş | 138 | 6 | 27 | 1,7 | 4,5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tam Buğday Erişte (Çiğ) | Çiğ | 329 | 13 | 68 | 2,5 | 9 | 80 | 1 Porsiyon 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sebzeli Erişte (Çiğ) | Çiğ | 346 | 12 | 72 | 2 | 4 | 80 | 1 Porsiyon 80 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Sebzeler (77)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Domates (Çiğ) | Çiğ | 18 | 0,9 | 3,9 | 0,2 | 1,2 | 100 | — | USDA SR Legacy |
| Salatalık (Çiğ) | Çiğ | 15 | 0,7 | 3,6 | 0,1 | 0,5 | 100 | — | USDA SR Legacy |
| Yeşil Biber (Sivri) (Çiğ) | Çiğ | 20 | 0,9 | 4,6 | 0,2 | 1,7 | 50 | — | USDA SR Legacy |
| Kırmızı Biber (Kapya) (Çiğ) | Çiğ | 31 | 1 | 6 | 0,3 | 2,1 | 100 | — | USDA SR Legacy |
| Patlıcan (Çiğ) | Çiğ | 25 | 1 | 5,9 | 0,2 | 3 | 150 | — | USDA SR Legacy |
| Kabak (Çiğ) | Çiğ | 17 | 1,2 | 3,1 | 0,3 | 1 | 150 | — | USDA SR Legacy |
| Havuç (Çiğ) | Çiğ | 41 | 0,9 | 9,6 | 0,2 | 2,8 | 80 | — | USDA SR Legacy |
| Patates (Çiğ) | Çiğ | 77 | 2 | 17,5 | 0,1 | 2,2 | 150 | — | USDA SR Legacy |
| Tatlı Patates (Çiğ) | Çiğ | 86 | 1,6 | 20,1 | 0,1 | 3 | 150 | — | USDA SR Legacy |
| Kuru Soğan (Çiğ) | Çiğ | 40 | 1,1 | 9,3 | 0,1 | 1,7 | 50 | — | USDA SR Legacy |
| Taze Soğan (Çiğ) | Çiğ | 32 | 1,8 | 7,3 | 0,2 | 2,6 | 30 | — | USDA SR Legacy |
| Sarımsak (Çiğ) | Çiğ | 149 | 6,4 | 33,1 | 0,5 | 2,1 | 5 | — | USDA SR Legacy |
| Ispanak (Çiğ) | Çiğ | 23 | 2,9 | 3,6 | 0,4 | 2,2 | 150 | — | USDA SR Legacy |
| Pazı (Çiğ) | Çiğ | 19 | 1,8 | 3,7 | 0,2 | 1,6 | 150 | — | USDA SR Legacy |
| Kara Lahana (Çiğ) | Çiğ | 49 | 4,3 | 8,8 | 0,9 | 3,6 | 150 | — | USDA SR Legacy |
| Marul (Çiğ) | Çiğ | 15 | 1,4 | 2,9 | 0,2 | 1,3 | 50 | — | USDA SR Legacy |
| Göbek Marul (Aysberg) (Çiğ) | Çiğ | 14 | 0,9 | 3 | 0,1 | 1,2 | 50 | — | USDA SR Legacy |
| Roka (Çiğ) | Çiğ | 25 | 2,6 | 3,7 | 0,7 | 1,6 | 30 | — | USDA SR Legacy |
| Maydanoz (Çiğ) | Çiğ | 36 | 3 | 6,3 | 0,8 | 3,3 | 20 | — | USDA SR Legacy |
| Dereotu (Çiğ) | Çiğ | 43 | 3,5 | 7 | 1,1 | 2,1 | 10 | — | USDA SR Legacy |
| Taze Nane (Çiğ) | Çiğ | 70 | 3,8 | 14,9 | 0,9 | 8 | 5 | — | USDA SR Legacy |
| Semizotu (Çiğ) | Çiğ | 20 | 2 | 3,4 | 0,4 | 0 | 100 | — | USDA SR Legacy |
| Brokoli (Çiğ) | Çiğ | 34 | 2,8 | 6,6 | 0,4 | 2,6 | 150 | — | USDA SR Legacy |
| Karnabahar (Çiğ) | Çiğ | 25 | 1,9 | 5 | 0,3 | 2 | 150 | — | USDA SR Legacy |
| Beyaz Lahana (Çiğ) | Çiğ | 25 | 1,3 | 5,8 | 0,1 | 2,5 | 150 | — | USDA SR Legacy |
| Kırmızı Lahana (Çiğ) | Çiğ | 31 | 1,4 | 7,4 | 0,2 | 2,1 | 100 | — | USDA SR Legacy |
| Brüksel Lahanası (Çiğ) | Çiğ | 43 | 3,4 | 9 | 0,3 | 3,8 | 100 | — | USDA SR Legacy |
| Taze Fasulye (Çiğ) | Çiğ | 31 | 1,8 | 7 | 0,2 | 2,7 | 150 | — | USDA SR Legacy |
| Bamya (Çiğ) | Çiğ | 33 | 1,9 | 7,5 | 0,2 | 3,2 | 150 | — | USDA SR Legacy |
| Pırasa (Çiğ) | Çiğ | 61 | 1,5 | 14,2 | 0,3 | 1,8 | 150 | — | USDA SR Legacy |
| Kereviz (Kök) (Çiğ) | Çiğ | 42 | 1,5 | 9,2 | 0,3 | 1,8 | 150 | — | USDA SR Legacy |
| Kereviz Sapı (Çiğ) | Çiğ | 16 | 0,7 | 3 | 0,2 | 1,6 | 50 | — | USDA SR Legacy |
| Enginar (Çiğ) | Çiğ | 47 | 3,3 | 10,5 | 0,2 | 5,4 | 120 | — | USDA SR Legacy |
| Mantar (Kültür) (Çiğ) | Çiğ | 22 | 3,1 | 3,3 | 0,3 | 1 | 100 | — | USDA SR Legacy |
| Pancar (Çiğ) | Çiğ | 43 | 1,6 | 9,6 | 0,2 | 2,8 | 100 | — | USDA SR Legacy |
| Kırmızı Turp (Çiğ) | Çiğ | 16 | 0,7 | 3,4 | 0,1 | 1,6 | 50 | — | USDA SR Legacy |
| Şalgam (Çiğ) | Çiğ | 28 | 0,9 | 6,4 | 0,1 | 1,8 | 100 | — | USDA SR Legacy |
| Kuşkonmaz (Çiğ) | Çiğ | 20 | 2,2 | 3,9 | 0,1 | 2,1 | 100 | — | USDA SR Legacy |
| Taze Bezelye (Çiğ) | Çiğ | 81 | 5,4 | 14,5 | 0,4 | 5,7 | 100 | — | USDA SR Legacy |
| Taze Bakla (Çiğ) | Çiğ | 88 | 7,9 | 17,6 | 0,7 | 7,5 | 100 | — | USDA SR Legacy |
| Mısır (Taze Koçan) (Çiğ) | Çiğ | 86 | 3,3 | 18,7 | 1,4 | 2 | 100 | — | USDA SR Legacy |
| Brokoli (Haşlanmış) (Pişmiş) | Pişmiş | 35 | 2,4 | 7,2 | 0,4 | 3,3 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karnabahar (Haşlanmış) (Pişmiş) | Pişmiş | 24 | 1,8 | 4,1 | 0,5 | 2,3 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Brüksel Lahanası (Haşlanmış) (Pişmiş) | Pişmiş | 38 | 2,6 | 7,1 | 0,5 | 2,6 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ispanak (Haşlanmış) (Pişmiş) | Pişmiş | 25 | 3 | 3,8 | 0,3 | 2,4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Fasulye (Haşlanmış) (Pişmiş) | Pişmiş | 36 | 1,9 | 7,9 | 0,3 | 3,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Havuç (Haşlanmış) (Pişmiş) | Pişmiş | 32 | 0,8 | 8,2 | 0,2 | 3 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak (Haşlanmış) (Pişmiş) | Pişmiş | 22 | 1,1 | 3,9 | 0,4 | 1 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patates (Haşlanmış) (Pişmiş) | Pişmiş | 85 | 1,9 | 20 | 0,1 | 1,8 | 150 | Adet · Küçük 100 g, Adet · Orta 150 g, Adet · Büyük 220 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kırmızı Pancar (Haşlanmış) (Pişmiş) | Pişmiş | 45 | 1,7 | 10 | 0,2 | 2 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kapya Biber (Közlenmiş) (Pişmiş) | Pişmiş | 29 | 1 | 6,5 | 0,3 | 1,9 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mısır (Konserve, Süzülmüş) (Pişmiş) | Pişmiş | 91 | 2,3 | 19 | 1,2 | 2,4 | 80 | 1 Porsiyon 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Garnitür (Konserve Bezelye-Havuç-Patates) (Pişmiş) | Pişmiş | 51 | 2,5 | 11 | 0,4 | 3,5 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çarliston Biber (Çiğ) | Çiğ | 20 | 0,9 | 4,6 | 0,2 | 1,7 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dolmalık Biber (Çiğ) | Çiğ | 20 | 0,9 | 4,6 | 0,2 | 1,7 | 80 | 1 Adet 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Acı Sivri Biber (Çiğ) | Çiğ | 43 | 1,9 | 8,8 | 0,4 | 1,5 | 10 | 1 Adet 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Jalapeno Biber (Çiğ) | Çiğ | 28 | 0,9 | 6,5 | 0,4 | 2,8 | 15 | 1 Adet 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cherry Domates (Çiğ) | Çiğ | 19 | 0,9 | 3,9 | 0,2 | 1,2 | 15 | 1 Adet 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzukulağı (Çiğ) | Çiğ | 21 | 2 | 3,2 | 0,7 | 2,9 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Tere (Çiğ) | Çiğ | 37 | 2,6 | 5,5 | 0,7 | 1,1 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindiba (Çiğ) | Çiğ | 20 | 1,7 | 4,7 | 0,3 | 4 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Fesleğen (Reyhan) (Çiğ) | Çiğ | 26 | 3,2 | 2,7 | 0,6 | 1,6 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Frenk Soğanı (Çiğ) | Çiğ | 32 | 3,3 | 4,4 | 0,7 | 2,5 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Arpacık Soğan (Çiğ) | Çiğ | 72 | 2,5 | 16,8 | 0,1 | 3,2 | 15 | 1 Adet 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kırmızı Soğan (Çiğ) | Çiğ | 39 | 1,1 | 9,3 | 0,1 | 1,7 | 110 | 1 Adet 110 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yer Elması (Çiğ) | Çiğ | 74 | 2 | 17,4 | 0 | 1,6 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Siyah Turp (Çiğ) | Çiğ | 14 | 0,7 | 3,4 | 0,1 | 1,6 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Beyaz Turp (Daikon) (Çiğ) | Çiğ | 16 | 0,6 | 4,1 | 0,1 | 1,6 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| İstiridye Mantarı (Çiğ) | Çiğ | 37 | 3,3 | 6,1 | 0,4 | 2,3 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Kestane Mantarı (Çiğ) | Çiğ | 27 | 2,5 | 4,3 | 0,1 | 0,6 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Trüf Mantarı (Çiğ) | Çiğ | 47 | 6 | 7 | 0,5 | 5 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu Göbeği Mantarı (Kurutulmuş) (Çiğ) | Çiğ | 257 | 31 | 38 | 1,7 | 17 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Börülce (Çiğ) | Çiğ | 41 | 3 | 8 | 0,3 | 3 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuru Bamya (Çiçek Bamya) (Çiğ) | Çiğ | 258 | 13 | 62 | 1,5 | 28 | 100 | — | TürKomp / USDA / Türkiye ürün ortalaması |
| Kurutulmuş Domates (Yağsız) | Hazır | 282 | 14 | 55,8 | 3 | 12,3 | 5 | 1 Adet 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kurutulmuş Domates (Zeytinyağlı) | Hazır | 229 | 5 | 23,3 | 14,1 | 5,8 | 8 | 1 Adet 8 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Kişniş (Çiğ) | Çiğ | 23 | 2,1 | 3,7 | 0,5 | 2,8 | 5 | — | USDA SR Legacy |

## Meyveler (64)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Elma | Hazır | 52 | 0,3 | 13,8 | 0,2 | 2,4 | 150 | Adet · Küçük 130 g, Adet · Orta 180 g, Adet · Büyük 220 g | USDA SR Legacy |
| Armut | Hazır | 57 | 0,4 | 15,2 | 0,1 | 3,1 | 150 | Adet · Küçük 140 g, Adet · Orta 180 g, Adet · Büyük 230 g | USDA SR Legacy |
| Muz | Hazır | 89 | 1,1 | 22,8 | 0,3 | 2,6 | 120 | Adet · Küçük 80 g, Adet · Orta 105 g, Adet · Büyük 130 g | USDA SR Legacy |
| Portakal | Hazır | 47 | 0,9 | 11,8 | 0,1 | 2,4 | 150 | Adet · Küçük 100 g, Adet · Orta 130 g, Adet · Büyük 170 g | USDA SR Legacy |
| Mandalina | Hazır | 53 | 0,8 | 13,3 | 0,3 | 1,8 | 100 | Adet · Küçük 55 g, Adet · Orta 75 g, Adet · Büyük 95 g | USDA SR Legacy |
| Greyfurt | Hazır | 42 | 0,8 | 10,7 | 0,1 | 1,6 | 200 | — | USDA SR Legacy |
| Limon | Hazır | 29 | 1,1 | 9,3 | 0,3 | 2,8 | 30 | Adet · Küçük 60 g, Adet · Orta 80 g, Adet · Büyük 100 g | USDA SR Legacy |
| Çilek | Hazır | 32 | 0,7 | 7,7 | 0,3 | 2 | 150 | — | USDA SR Legacy |
| Kiraz | Hazır | 63 | 1,1 | 16 | 0,2 | 2,1 | 100 | — | USDA SR Legacy |
| Vişne | Hazır | 50 | 1 | 12,2 | 0,3 | 1,6 | 100 | — | USDA SR Legacy |
| Üzüm | Hazır | 69 | 0,7 | 18,1 | 0,2 | 0,9 | 100 | — | USDA SR Legacy |
| Karpuz | Hazır | 30 | 0,6 | 7,6 | 0,2 | 0,4 | 250 | — | USDA SR Legacy |
| Kavun | Hazır | 34 | 0,8 | 8,2 | 0,2 | 0,9 | 200 | — | USDA SR Legacy |
| Şeftali | Hazır | 39 | 0,9 | 9,5 | 0,3 | 1,5 | 150 | Adet · Küçük 120 g, Adet · Orta 150 g, Adet · Büyük 180 g | USDA SR Legacy |
| Nektarin | Hazır | 44 | 1,1 | 10,6 | 0,3 | 1,7 | 150 | Adet · Küçük 110 g, Adet · Orta 140 g, Adet · Büyük 170 g | USDA SR Legacy |
| Kayısı | Hazır | 48 | 1,4 | 11,1 | 0,4 | 2 | 120 | Adet · Küçük 30 g, Adet · Orta 40 g, Adet · Büyük 50 g | USDA SR Legacy |
| Erik | Hazır | 46 | 0,7 | 11,4 | 0,3 | 1,4 | 100 | Adet · Küçük 30 g, Adet · Orta 45 g, Adet · Büyük 60 g | USDA SR Legacy |
| Taze İncir | Hazır | 74 | 0,8 | 19,2 | 0,3 | 2,9 | 100 | Adet · Küçük 40 g, Adet · Orta 50 g, Adet · Büyük 65 g | USDA SR Legacy |
| Nar | Hazır | 83 | 1,7 | 18,7 | 1,2 | 4 | 100 | Adet · Küçük 130 g, Adet · Orta 175 g, Adet · Büyük 230 g | USDA SR Legacy |
| Kivi | Hazır | 61 | 1,1 | 14,7 | 0,5 | 3 | 100 | Adet · Küçük 55 g, Adet · Orta 70 g, Adet · Büyük 85 g | USDA SR Legacy |
| Ananas | Hazır | 50 | 0,5 | 13,1 | 0,1 | 1,4 | 150 | — | USDA SR Legacy |
| Mango | Hazır | 60 | 0,8 | 15 | 0,4 | 1,6 | 150 | — | USDA SR Legacy |
| Avokado | Hazır | 160 | 2 | 8,5 | 14,7 | 6,7 | 60 | Adet · Küçük 110 g, Adet · Orta 140 g, Adet · Büyük 180 g | USDA SR Legacy |
| Yaban Mersini | Hazır | 57 | 0,7 | 14,5 | 0,3 | 2,4 | 100 | — | USDA SR Legacy |
| Ahududu | Hazır | 52 | 1,2 | 11,9 | 0,7 | 6,5 | 100 | — | USDA SR Legacy |
| Böğürtlen | Hazır | 43 | 1,4 | 9,6 | 0,5 | 5,3 | 100 | — | USDA SR Legacy |
| Dut | Hazır | 43 | 1,4 | 9,8 | 0,4 | 1,7 | 100 | — | USDA SR Legacy |
| Ayva | Hazır | 57 | 0,4 | 15,3 | 0,1 | 1,9 | 150 | Adet · Küçük 200 g, Adet · Orta 250 g, Adet · Büyük 300 g | USDA SR Legacy |
| Trabzon Hurması | Hazır | 70 | 0,6 | 18,6 | 0,2 | 3,6 | 150 | Adet · Küçük 150 g, Adet · Orta 170 g, Adet · Büyük 200 g | USDA SR Legacy |
| Yenidünya | Hazır | 47 | 0,4 | 12,1 | 0,2 | 1,7 | 100 | — | USDA SR Legacy |
| Hurma (Medjool) | Hazır | 277 | 1,8 | 75 | 0,2 | 6,7 | 24 | 1 Adet 21 g | USDA SR Legacy |
| Kuru Kayısı | Hazır | 241 | 3,4 | 62,6 | 0,5 | 7,3 | 30 | 1 Adet 8 g | USDA SR Legacy |
| Kuru İncir | Hazır | 249 | 3,3 | 63,9 | 0,9 | 9,8 | 30 | 1 Adet 20 g | USDA SR Legacy |
| Kuru Üzüm | Hazır | 299 | 3,1 | 79,2 | 0,5 | 3,7 | 20 | — | USDA SR Legacy |
| Kuru Erik | Hazır | 240 | 2,2 | 63,9 | 0,4 | 7,1 | 30 | 1 Adet 9 g | USDA SR Legacy |
| Yeşil Elma (Granny Smith) | Hazır | 52 | 0,4 | 13,6 | 0,2 | 2,8 | 180 | Adet · Küçük 130 g, Adet · Orta 180 g, Adet · Büyük 230 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kırmızı Elma (Starking) | Hazır | 55 | 0,3 | 14,2 | 0,2 | 2,3 | 180 | Adet · Küçük 130 g, Adet · Orta 180 g, Adet · Büyük 230 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Amasya Elması | Hazır | 52 | 0,3 | 13,5 | 0,2 | 2,4 | 140 | Adet · Küçük 100 g, Adet · Orta 140 g, Adet · Büyük 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Siyah Üzüm | Hazır | 75 | 0,7 | 18 | 0,2 | 0,9 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çekirdeksiz Yeşil Üzüm | Hazır | 75 | 0,7 | 18,1 | 0,2 | 0,9 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Can Erik | Hazır | 43 | 0,8 | 10 | 0,3 | 1,4 | 12 | 1 Adet 12 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mürdüm Eriği | Hazır | 48 | 0,7 | 11,4 | 0,3 | 1,4 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kızılcık | Hazır | 56 | 0,8 | 13,5 | 0,2 | 1,5 | 100 | 1 Kase 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karadut | Hazır | 45 | 1,4 | 9,8 | 0,4 | 1,7 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Frenk Üzümü | Hazır | 62 | 1,4 | 15,4 | 0,4 | 4,3 | 100 | 1 Kase 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Altın Çilek | Hazır | 59 | 1,9 | 11,2 | 0,7 | 0 | 5 | 1 Adet 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kumkuat | Hazır | 66 | 1,9 | 15,9 | 0,9 | 6,5 | 20 | 1 Adet 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pomelo | Hazır | 40 | 0,8 | 9,6 | 0 | 1 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kan Portakalı | Hazır | 47 | 0,9 | 11,8 | 0,1 | 2,4 | 150 | Adet · Küçük 110 g, Adet · Orta 150 g, Adet · Büyük 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yıldız Meyvesi (Carambola) | Hazır | 28 | 1 | 6,7 | 0,3 | 2,8 | 90 | 1 Adet 90 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ejder Meyvesi (Pitaya) | Hazır | 54 | 1,2 | 13 | 0,4 | 3 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Papaya | Hazır | 45 | 0,5 | 10,8 | 0,3 | 1,7 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çarkıfelek (Passion Fruit) | Hazır | 88 | 2,2 | 23,4 | 0,7 | 10,4 | 18 | 1 Adet 18 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindistan Cevizi (Taze) | Hazır | 358 | 3,3 | 15,2 | 33,5 | 9 | 40 | 1 Porsiyon 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yaban Mersini (Kuru) | Hazır | 338 | 2,5 | 80 | 2,5 | 7,5 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Turna Yemişi (Kuru, Cranberry) | Hazır | 328 | 0,1 | 82 | 1,1 | 5,3 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dut Kurusu (Beyaz) | Hazır | 307 | 3,5 | 75 | 1 | 8 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Elma Kurusu | Hazır | 253 | 0,9 | 65,9 | 0,3 | 8,7 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Muz Cipsi | Hazır | 530 | 2,3 | 58,4 | 33,6 | 7,7 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gün Kurusu Kayısı | Hazır | 254 | 3,4 | 62,6 | 0,5 | 7,3 | 8 | 1 Adet 8 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cennet Hurması Kurusu | Hazır | 275 | 1,5 | 73 | 0,6 | 14 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İğde | Hazır | 286 | 3 | 70 | 1,5 | 10 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hünnap (Taze) | Hazır | 87 | 1,2 | 20,2 | 0,2 | 0 | 10 | 1 Adet 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Keçiboynuzu (Kuru Harnup) | Hazır | 301 | 4,6 | 88,9 | 0,7 | 39,8 | 15 | 1 Adet 15 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Süt & Süt Ürünleri (30)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| İnek Sütü (Tam Yağlı %3) | Hazır | 61 | 3,2 | 4,8 | 3,3 | 0 | 200 | 1 Bardak 200 ml | USDA SR Legacy |
| İnek Sütü (Yarım Yağlı %1.5) | Hazır | 46 | 3,3 | 4,8 | 1,5 | 0 | 200 | 1 Bardak 200 ml | TürKomp/TR ürün ort. |
| İnek Sütü (Yağsız) | Hazır | 34 | 3,4 | 5 | 0,1 | 0 | 200 | 1 Bardak 200 ml | USDA SR Legacy |
| Keçi Sütü | Hazır | 69 | 3,6 | 4,5 | 4,1 | 0 | 200 | 1 Bardak 200 ml | USDA SR Legacy |
| Yoğurt (Tam Yağlı) | Hazır | 61 | 3,5 | 4,7 | 3,3 | 0 | 150 | — | USDA SR Legacy |
| Yoğurt (Yarım Yağlı) | Hazır | 52 | 3,8 | 4,9 | 1,8 | 0 | 150 | — | TürKomp/TR ürün ort. |
| Süzme Yoğurt (Tam Yağlı) | Hazır | 97 | 9 | 4 | 5 | 0 | 150 | — | USDA SR Legacy |
| Süzme Yoğurt (Yağsız) | Hazır | 59 | 10,2 | 3,6 | 0,4 | 0 | 150 | — | USDA SR Legacy |
| Ayran | Hazır | 36 | 1,7 | 2,6 | 1,8 | 0 | 200 | 1 Bardak 200 ml, 1 Kutu 300 ml | TürKomp/TR ürün ort. |
| Kefir (Az Yağlı) | Hazır | 41 | 3,8 | 4,5 | 0,9 | 0 | 200 | 1 Bardak 200 ml | USDA SR Legacy |
| Kaymak (Manda) | Hazır | 544 | 2,5 | 3 | 58 | 0 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kaymak (İnek) | Hazır | 428 | 2,5 | 3,2 | 45 | 0 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Laktozsuz Süt (Yarım Yağlı) | Hazır | 46 | 3,2 | 4,8 | 1,5 | 0 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Laktozsuz Süt (Tam Yağlı) | Hazır | 60 | 3,2 | 4,7 | 3,2 | 0 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaf Sütü (Şekersiz) | Hazır | 42 | 1 | 6,5 | 1,5 | 0,8 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindistan Cevizi Sütü (İçilebilir) | Hazır | 29 | 0,2 | 2,7 | 2 | 0,1 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Fındık Sütü (Şekersiz) | Hazır | 25 | 0,4 | 1,5 | 2 | 0,3 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Yüksek Proteinli Süt | Hazır | 54 | 6 | 4,8 | 1,2 | 0 | 200 | 1 Bardak 200 ml, 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kefir (Tam Yağlı, Sade) | Hazır | 61 | 3,3 | 4,5 | 3,3 | 0 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kefir (Çilekli) | Hazır | 66 | 3 | 10 | 1,5 | 0 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kefir (Orman Meyveli) | Hazır | 66 | 3 | 10 | 1,5 | 0 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Yüksek Proteinli Kefir | Hazır | 56 | 6,5 | 4 | 1,5 | 0 | 200 | 1 Bardak 200 ml, 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Manda Yoğurdu | Hazır | 104 | 4,5 | 4,6 | 7,5 | 0 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ev Yapımı Yoğurt | Hazır | 62 | 3,5 | 4,5 | 3,3 | 0 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kaymaklı Yoğurt | Hazır | 77 | 3,6 | 4,5 | 5 | 0 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Probiyotik Yoğurt (Sade) | Hazır | 62 | 3,8 | 5 | 3 | 0 | 125 | 1 Kase 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Probiyotik Yoğurt (Meyveli) | Hazır | 87 | 3,3 | 13 | 2,5 | 0,2 | 125 | 1 Kase 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Meyveli Yoğurt (Çilekli) | Hazır | 92 | 3,2 | 14 | 2,6 | 0,2 | 125 | 1 Kase 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Meyveli Yoğurt (Orman Meyveli) | Hazır | 92 | 3,2 | 14 | 2,6 | 0,3 | 125 | 1 Kase 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Proteinli Süzme Yoğurt (Meyveli Quark) | Hazır | 74 | 9 | 9 | 0,3 | 0,3 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Peynirler (35)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Beyaz Peynir (Tam Yağlı) | Hazır | 264 | 14,2 | 4,1 | 21,3 | 0 | 30 | — | USDA SR Legacy |
| Beyaz Peynir (Light) | Hazır | 180 | 18 | 2 | 11 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Kaşar Peyniri | Hazır | 375 | 26 | 1,5 | 29,5 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Kaşar Peyniri (Light) | Hazır | 290 | 28 | 2 | 19 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Lor Peyniri | Hazır | 98 | 11,1 | 3,4 | 4,3 | 0 | 50 | — | USDA SR Legacy |
| Labne | Hazır | 190 | 6 | 4 | 17 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Tulum Peyniri | Hazır | 370 | 22 | 2 | 30 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Mozzarella (Yarım Yağlı) | Hazır | 254 | 24,3 | 2,8 | 15,9 | 0 | 30 | — | USDA SR Legacy |
| Hellim Peyniri | Hazır | 321 | 22 | 2,2 | 25 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Krem Peynir | Hazır | 342 | 5,9 | 5,5 | 34,2 | 0 | 20 | — | USDA SR Legacy |
| Süzme Peynir (Tam Yağlı) | Hazır | 250 | 16 | 2 | 20 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Süzme Peynir (Light) | Hazır | 160 | 18 | 2,5 | 9 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Çökelek | Hazır | 95 | 16 | 3,5 | 2 | 0 | 50 | — | TürKomp/TR ürün ort. |
| Dil Peyniri | Hazır | 280 | 22 | 1,5 | 21 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Örgü Peyniri | Hazır | 300 | 22 | 1,5 | 23 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Quark (Az Yağlı) | Hazır | 67 | 12 | 4 | 0,2 | 0 | 100 | — | TürKomp/TR ürün ort. |
| Ezine Beyaz Peynir (Koyun) | Hazır | 286 | 16 | 1,5 | 24 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ezine Beyaz Peynir (Keçi) | Hazır | 272 | 17 | 1,5 | 22 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ezine Beyaz Peynir (İnek) | Hazır | 254 | 17 | 1,5 | 20 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Köy Peyniri | Hazır | 250 | 16 | 1,5 | 20 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İzmir Tulum Peyniri | Hazır | 278 | 18 | 2 | 22 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Erzincan Tulum Peyniri | Hazır | 394 | 25 | 1,5 | 32 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Eski Kaşar Peyniri (Kars) | Hazır | 395 | 28 | 1 | 31 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çeçil Peyniri (Tel Peynir) | Hazır | 239 | 25 | 1 | 15 | 0 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mihaliç Peyniri | Hazır | 348 | 27 | 1,5 | 26 | 0 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Van Otlu Peyniri | Hazır | 275 | 18 | 1,5 | 22 | 0,3 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cheddar Peyniri | Hazır | 402 | 24,9 | 1,3 | 33 | 0 | 20 | 1 Dilim 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Parmesan Peyniri | Hazır | 388 | 35,8 | 3,2 | 25,8 | 0 | 5 | 1 Kaşık 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gouda Peyniri | Hazır | 355 | 25 | 2,2 | 27,4 | 0 | 20 | 1 Dilim 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Edam Peyniri | Hazır | 356 | 25 | 1,4 | 27,8 | 0 | 20 | 1 Dilim 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ricotta Peyniri | Hazır | 174 | 11,3 | 3 | 13 | 0 | 30 | 1 Kaşık 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mascarpone Peyniri | Hazır | 434 | 4,6 | 4,8 | 44 | 0 | 30 | 1 Kaşık 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Üçgen Peynir | Hazır | 240 | 9 | 6 | 20 | 0 | 15 | 1 Adet 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Burgu Peyniri | Hazır | 276 | 22 | 2 | 20 | 0 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Top Peynir (Bilye) | Hazır | 284 | 15 | 2 | 24 | 0 | 10 | 1 Adet 10 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Kuruyemiş & Tohumlar (35)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Ceviz İçi | Hazır | 654 | 15,2 | 13,7 | 65,2 | 6,7 | 15 | 1 Adet 5 g | USDA SR Legacy |
| Badem | Hazır | 579 | 21,2 | 21,6 | 49,9 | 12,5 | 15 | 1 Adet 1,2 g | USDA SR Legacy |
| Fındık | Hazır | 628 | 15 | 16,7 | 60,8 | 9,7 | 15 | 1 Adet 1 g | USDA SR Legacy |
| Antep Fıstığı | Hazır | 560 | 20,2 | 27,2 | 45,3 | 10,6 | 15 | — | USDA SR Legacy |
| Kaju | Hazır | 553 | 18,2 | 30,2 | 43,9 | 3,3 | 15 | — | USDA SR Legacy |
| Yer Fıstığı | Hazır | 567 | 25,8 | 16,1 | 49,2 | 8,5 | 15 | — | USDA SR Legacy |
| Kabak Çekirdeği İçi | Hazır | 559 | 30,2 | 10,7 | 49,1 | 6 | 15 | — | USDA SR Legacy |
| Ay Çekirdeği İçi | Hazır | 584 | 20,8 | 20 | 51,5 | 8,6 | 15 | — | USDA SR Legacy |
| Chia Tohumu | Hazır | 486 | 16,5 | 42,1 | 30,7 | 34,4 | 10 | — | USDA SR Legacy |
| Keten Tohumu | Hazır | 534 | 18,3 | 28,9 | 42,2 | 27,3 | 10 | — | USDA SR Legacy |
| Susam | Hazır | 573 | 17,7 | 23,4 | 49,7 | 11,8 | 10 | — | USDA SR Legacy |
| Leblebi | Hazır | 365 | 22 | 58 | 5,5 | 16 | 30 | — | TürKomp/TR ürün ort. |
| Hindistan Cevizi (Kurutulmuş) | Hazır | 660 | 6,9 | 23,7 | 64,5 | 16,3 | 10 | — | USDA SR Legacy |
| Fıstık Ezmesi (Şekersiz) | Hazır | 588 | 25,1 | 20 | 50,4 | 6 | 15 | Kaşık · Tatlı Kaşığı 8 g, Kaşık · Yemek Kaşığı 16 g | USDA SR Legacy |
| Badem Ezmesi (Şekersiz) | Hazır | 614 | 21 | 18,8 | 55,5 | 10,3 | 15 | Kaşık · Tatlı Kaşığı 8 g, Kaşık · Yemek Kaşığı 16 g | USDA SR Legacy |
| Badem Unu | Hazır | 590 | 22 | 19 | 53 | 10 | 30 | — | USDA SR Legacy |
| Kavrulmuş Badem | Hazır | 633 | 21 | 19 | 55 | 11 | 1.2 | 1 Adet 1,2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kavrulmuş Fındık | Hazır | 673 | 15 | 17,6 | 62,4 | 9,4 | 1.5 | 1 Adet 1,5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Brezilya Cevizi | Hazır | 694 | 14,3 | 12,3 | 67 | 7,5 | 5 | 1 Adet 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pikan Cevizi | Hazır | 721 | 9,2 | 13,9 | 72 | 9,6 | 4 | 1 Adet 4 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makadamya Fındığı | Hazır | 752 | 7,9 | 13,8 | 75,8 | 8,6 | 2.5 | 1 Adet 2,5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çam Fıstığı (Dolmalık Fıstık) | Hazır | 715 | 13,7 | 13,1 | 68,4 | 3,7 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kestane (Kebap) | Hazır | 234 | 3,2 | 53 | 2,2 | 5,1 | 10 | 1 Adet 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kestane (Haşlanmış) | Hazır | 125 | 2 | 28 | 1,4 | 4 | 10 | 1 Adet 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Beyaz Leblebi | Hazır | 324 | 20 | 55 | 6 | 15 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çıtır Leblebi (Tuzlu) | Hazır | 348 | 18 | 58 | 8 | 14 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Çekirdeği (Kabuklu Tartım) | Hazır | 350 | 18 | 6 | 29 | 3,6 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ay Çekirdeği (Kabuklu Tartım) | Hazır | 332 | 11,5 | 11 | 28 | 4,8 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kenevir Tohumu | Hazır | 592 | 31,6 | 8,7 | 48,8 | 4 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Haşhaş Tohumu | Hazır | 519 | 18 | 28 | 41,6 | 19,5 | 5 | 1 Kaşık 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çörek Otu | Hazır | 434 | 20 | 44 | 22 | 10 | 3 | 1 Kaşık 3 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fındık Ezmesi (%100, Şekersiz) | Hazır | 659 | 15 | 17 | 61 | 9 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Antep Fıstığı Ezmesi (Şekersiz) | Hazır | 596 | 20 | 26 | 48 | 10 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ceviz Ezmesi | Hazır | 684 | 15 | 13 | 65 | 6,7 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kaju Ezmesi | Hazır | 621 | 17,6 | 27,6 | 49,4 | 2 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Ekmek & Unlu Mamuller (42)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Beyaz Ekmek | Hazır | 266 | 7,6 | 50,6 | 3,3 | 2,4 | 50 | Dilim · İnce 20 g, Dilim · Normal 30 g | USDA SR Legacy |
| Tam Buğday Ekmeği | Hazır | 252 | 12,4 | 42,7 | 3,5 | 6 | 50 | Dilim · İnce 20 g, Dilim · Normal 30 g | USDA SR Legacy |
| Çavdar Ekmeği | Hazır | 259 | 8,5 | 48,3 | 3,3 | 5,8 | 50 | Dilim · İnce 20 g, Dilim · Normal 30 g | USDA SR Legacy |
| Lavaş | Hazır | 275 | 9 | 55 | 1,2 | 2,2 | 50 | 1 Adet 50 g | TürKomp/TR ürün ort. |
| Tam Buğday Lavaş | Hazır | 260 | 9,5 | 48 | 3,5 | 6 | 50 | 1 Adet 50 g | TürKomp/TR ürün ort. |
| Bazlama | Hazır | 260 | 8,5 | 51 | 2 | 2 | 80 | 1 Adet 120 g | TürKomp/TR ürün ort. |
| Simit | Hazır | 330 | 10 | 58 | 6,5 | 2,5 | 100 | 1 Adet 100 g | TürKomp/TR ürün ort. |
| Galeta | Hazır | 390 | 12,1 | 76,6 | 3,2 | 6,3 | 20 | 1 Adet 8 g | USDA SR Legacy |
| Pirinç Patlağı | Hazır | 387 | 8,2 | 81,5 | 2,8 | 4,2 | 10 | 1 Adet 9 g | USDA SR Legacy |
| Ekşi Mayalı Ekmek | Hazır | 272 | 10,8 | 51,9 | 2,4 | 2,2 | 50 | Dilim · İnce 25 g, Dilim · Normal 40 g | USDA SR Legacy |
| Yufka (Çiğ) | Çiğ | 300 | 9,5 | 62 | 1,5 | 2,5 | 50 | — | TürKomp/TR ürün ort. |
| Karabuğday Patlağı | Hazır | 380 | 13 | 75 | 3 | 6 | 10 | 1 Adet 8 g | TürKomp/TR ürün ort. |
| Tam Buğday Galeta | Hazır | 390 | 13 | 70 | 5 | 10 | 20 | 1 Adet 8 g | TürKomp/TR ürün ort. |
| Ramazan Pidesi | Hazır | 260 | 8,5 | 52 | 2,5 | 2,2 | 50 | 1 Dilim 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tırnak Pide | Hazır | 259 | 9 | 50 | 3 | 2,2 | 200 | 1 Adet 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kepek Ekmeği | Hazır | 229 | 9 | 45 | 3 | 7 | 20 | Dilim · İnce 20 g, Dilim · Normal 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çok Tahıllı Ekmek (Çekirdekli) | Hazır | 240 | 10 | 40 | 6 | 7 | 20 | Dilim · İnce 20 g, Dilim · Normal 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ruşeymli Ekmek | Hazır | 236 | 10 | 44 | 3,5 | 6 | 20 | Dilim · İnce 20 g, Dilim · Normal 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mısır Ekmeği (Karadeniz) | Hazır | 239 | 6 | 42 | 6 | 3,5 | 60 | 1 Dilim 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tandır Ekmeği | Hazır | 251 | 8,5 | 52 | 1,5 | 2,5 | 50 | 1 Dilim 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuru Yufka Ekmeği | Hazır | 328 | 10 | 70 | 1,5 | 3 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Islatılmış Yufka Ekmeği | Hazır | 189 | 6 | 40 | 1 | 1,8 | 80 | 1 Adet 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hamburger Ekmeği | Hazır | 272 | 9 | 50 | 4,5 | 2,4 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Baget Ekmek | Hazır | 265 | 9 | 55 | 1,5 | 2,5 | 40 | 1 Dilim 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ciabatta Ekmeği | Hazır | 259 | 9 | 49 | 3,5 | 2,3 | 80 | 1 Adet 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tortilla (Sade) | Hazır | 289 | 8 | 50 | 7 | 3 | 45 | 1 Adet 45 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tortilla (Tam Buğday) | Hazır | 267 | 9 | 45 | 7 | 6 | 45 | 1 Adet 45 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Susamsız Simit | Hazır | 302 | 10 | 58 | 4 | 2,8 | 100 | 1 Adet 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tereyağlı Simit | Hazır | 377 | 10 | 52 | 15 | 3 | 110 | 1 Adet 110 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Galeta Unu | Hazır | 376 | 13 | 72 | 5 | 4,5 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mısır Gevreği (Şekersiz) | Hazır | 368 | 7,5 | 84 | 0,9 | 3,3 | 30 | 1 Kase 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaflı Müsli (Şekersiz) | Hazır | 342 | 10 | 66 | 6 | 8 | 50 | 1 Kase 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Meyveli Müsli | Hazır | 344 | 9 | 68 | 5,5 | 7 | 50 | 1 Kase 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Granola (Ballı, Kuruyemişli) | Hazır | 437 | 10 | 64 | 17 | 6 | 50 | 1 Kase 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Granola (Şekersiz, Fit) | Hazır | 412 | 12 | 55 | 18 | 9 | 50 | 1 Kase 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patlamış Mısır (Yağsız) | Hazır | 375 | 12,9 | 78 | 4,5 | 14,5 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patlamış Mısır (Yağlı, Tuzlu) | Hazır | 500 | 9 | 58 | 28 | 10 | 50 | 1 Porsiyon 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çavdar Krakeri (Wasa) | Hazır | 284 | 9 | 67 | 1,5 | 17 | 10 | 1 Adet 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kepekli Bisküvi (Eti Form) | Hazır | 416 | 8 | 64 | 16 | 8 | 8 | 1 Adet 8 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaflı Bisküvi (Burçak) | Hazır | 454 | 7 | 64 | 20 | 5 | 9 | 1 Adet 9 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tam Buğday Kraker | Hazır | 421 | 10 | 65 | 15 | 7 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çubuk Kraker | Hazır | 412 | 10 | 72 | 10 | 3 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Yağlar (16)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Zeytinyağı | Hazır | 884 | 0 | 0 | 100 | 0 | 10 | Kaşık · Tatlı Kaşığı 4,5 g, Kaşık · Yemek Kaşığı 13,5 g | USDA SR Legacy |
| Ayçiçek Yağı | Hazır | 884 | 0 | 0 | 100 | 0 | 10 | — | USDA SR Legacy |
| Hindistan Cevizi Yağı | Hazır | 892 | 0 | 0 | 99,1 | 0 | 10 | — | USDA SR Legacy |
| Tereyağı | Hazır | 717 | 0,9 | 0,1 | 81,1 | 0 | 10 | Kaşık · Tatlı Kaşığı 5 g, Kaşık · Yemek Kaşığı 14 g | USDA SR Legacy |
| Yeşil Zeytin | Hazır | 145 | 1 | 3,8 | 15,3 | 3,3 | 30 | 1 Adet 4 g | USDA SR Legacy |
| Siyah Zeytin | Hazır | 115 | 0,8 | 6,3 | 10,7 | 3,2 | 30 | 1 Adet 3,5 g | USDA SR Legacy |
| Margarin | Hazır | 717 | 0,2 | 0,7 | 80,5 | 0 | 10 | Kaşık · Tatlı Kaşığı 5 g, Kaşık · Yemek Kaşığı 14 g | USDA SR Legacy |
| Sızma Zeytinyağı (Soğuk Sıkım) | Hazır | 900 | 0 | 0 | 100 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mısırözü Yağı | Hazır | 900 | 0 | 0 | 100 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kanola Yağı | Hazır | 900 | 0 | 0 | 100 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fındık Yağı | Hazır | 900 | 0 | 0 | 100 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Susam Yağı | Hazır | 900 | 0 | 0 | 100 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Avokado Yağı | Hazır | 900 | 0 | 0 | 100 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sade Yağ (Ghee) | Hazır | 897 | 0,3 | 0 | 99,5 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İç Yağı | Hazır | 852 | 1,5 | 0 | 94 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuyruk Yağı | Hazır | 816 | 1,5 | 0 | 90 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Tatlandırıcı & Sürülebilir (26)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Bal | Hazır | 304 | 0,3 | 82,4 | 0 | 0,2 | 10 | Kaşık · Tatlı Kaşığı 7 g, Kaşık · Yemek Kaşığı 21 g | USDA SR Legacy |
| Üzüm Pekmezi | Hazır | 290 | 0,4 | 74 | 0,1 | 0 | 15 | Kaşık · Tatlı Kaşığı 7 g, Kaşık · Yemek Kaşığı 20 g | TürKomp/TR ürün ort. |
| Harnup Pekmezi | Hazır | 290 | 0,6 | 72 | 0,1 | 0 | 15 | — | TürKomp/TR ürün ort. |
| Tahin | Hazır | 595 | 17 | 21,2 | 53,8 | 9,3 | 15 | Kaşık · Tatlı Kaşığı 5 g, Kaşık · Yemek Kaşığı 15 g | USDA SR Legacy |
| Çilek Reçeli | Hazır | 278 | 0,4 | 68,9 | 0,1 | 1,1 | 15 | Kaşık · Tatlı Kaşığı 10 g, Kaşık · Yemek Kaşığı 20 g | USDA SR Legacy |
| Toz Şeker | Hazır | 387 | 0 | 100 | 0 | 0 | 5 | — | USDA SR Legacy |
| Kakao Tozu (Şekersiz) | Hazır | 228 | 19,6 | 57,9 | 13,7 | 37 | 5 | — | USDA SR Legacy |
| Bitter Çikolata (%70) | Hazır | 598 | 7,8 | 45,9 | 42,6 | 10,9 | 10 | — | USDA SR Legacy |
| Bitter Çikolata (%80) | Hazır | 600 | 9,5 | 35 | 47 | 12 | 10 | — | TürKomp/TR ürün ort. |
| Kakaolu Fındık Kreması | Hazır | 539 | 6,3 | 57,5 | 30,9 | 3,4 | 15 | Kaşık · Tatlı Kaşığı 7 g, Kaşık · Yemek Kaşığı 15 g | TürKomp/TR ürün ort. |
| Tahin-Pekmez (1:1) | Hazır | 443 | 8,7 | 47,6 | 27 | 4,6 | 20 | Kaşık · Tatlı Kaşığı 10 g, Kaşık · Yemek Kaşığı 20 g | TürKomp/TR ürün ort. |
| Çiçek Balı (Süzme) | Hazır | 329 | 0,3 | 82 | 0 | 0,2 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çam Balı | Hazır | 322 | 0,4 | 80 | 0 | 0 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Vişne Reçeli | Hazır | 261 | 0,4 | 65 | 0,1 | 0,8 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kayısı Reçeli | Hazır | 265 | 0,4 | 66 | 0,1 | 0,8 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gül Reçeli | Hazır | 280 | 0,1 | 70 | 0 | 0,2 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dut Pekmezi | Hazır | 308 | 1,5 | 75 | 0,2 | 0 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tahin (Kepekli) | Hazır | 634 | 18 | 24 | 54 | 10 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çifte Kavrulmuş Tahin | Hazır | 647 | 17 | 21 | 57 | 9 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindistan Cevizi Şekeri | Hazır | 377 | 1 | 92 | 0,5 | 0 | 5 | 1 Kaşık 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Esmer Şeker | Hazır | 392 | 0,1 | 98 | 0 | 0 | 5 | 1 Kaşık 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Akçaağaç Şurubu | Hazır | 269 | 0 | 67 | 0,1 | 0 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Agave Şurubu | Hazır | 308 | 0,1 | 76 | 0,5 | 0,2 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Stevia (Toz Tatlandırıcı) | Hazır | 0 | 0 | 0 | 0 | 0 | 1 | 1 Kaşık 1 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Eritritol | Hazır | 0 | 0 | 100 | 0 | 0 | 5 | 1 Kaşık 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tatlandırıcı Tablet | Hazır | 0 | 0 | 0 | 0 | 0 | 1 | 1 Adet 0,1 g | TürKomp / USDA / Türkiye ürün ortalaması |

## İşlenmiş Et & Şarküteri (4)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Sucuk (Çiğ) | Çiğ | 400 | 18 | 2 | 35,5 | 0 | 30 | 1 Dilim 6 g | TürKomp/TR ürün ort. |
| Pastırma | Hazır | 250 | 30 | 1 | 14 | 0 | 30 | 1 Dilim 8 g | TürKomp/TR ürün ort. |
| Salam (Dana) | Hazır | 250 | 13 | 3 | 21 | 0 | 30 | 1 Dilim 10 g | TürKomp/TR ürün ort. |
| Sosis (Piliç/Dana) | Hazır | 240 | 11 | 4 | 20 | 0 | 40 | 1 Adet 40 g | TürKomp/TR ürün ort. |

## Fast-food & Sokak Lezzetleri (65)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Patates Kızartması | Hazır | 312 | 3,4 | 41,4 | 15 | 3,8 | 115 | Porsiyon · Küçük 80 g, Porsiyon · Orta 115 g, Porsiyon · Büyük 155 g | USDA FNDDS |
| Hamburger | Hazır | 254 | 12,3 | 30 | 9,2 | 1,4 | 110 | 1 Adet 110 g | USDA FNDDS |
| Cheeseburger | Hazır | 263 | 13 | 28 | 11,5 | 1,5 | 120 | 1 Adet 120 g | USDA FNDDS |
| Pizza (Karışık) | Hazır | 266 | 11,4 | 33 | 9,7 | 2,3 | 100 | Dilim · İnce Hamur 80 g, Dilim · Kalın Hamur 125 g | USDA FNDDS |
| Tavuk Nugget | Hazır | 296 | 15,3 | 16,2 | 18,8 | 0,9 | 100 | 1 Adet 17 g | USDA FNDDS |
| Kızarmış Tavuk Kanat | Hazır | 290 | 24 | 9 | 17,5 | 0,3 | 100 | 1 Adet 32 g | USDA FNDDS |
| Kızarmış Tavuk But | Hazır | 265 | 21 | 8 | 16,5 | 0,3 | 100 | 1 Adet 85 g | USDA FNDDS |
| Tavuk Döner Dürüm | Hazır | 215 | 12,5 | 22 | 8,5 | 1,5 | 280 | 1 Adet 280 g | TürKomp/TR ürün ort. |
| Et Döner Dürüm | Hazır | 245 | 13 | 21 | 12 | 1,4 | 280 | 1 Adet 280 g | TürKomp/TR ürün ort. |
| Lahmacun | Hazır | 260 | 11 | 36 | 8 | 2,5 | 120 | 1 Adet 120 g | TürKomp/TR ürün ort. |
| Çiğ Köfte Dürüm | Hazır | 190 | 5 | 35 | 3,5 | 5 | 250 | 1 Adet 250 g | TürKomp/TR ürün ort. |
| Çiğ Köfte (Porsiyon, Lavaşsız) | Hazır | 165 | 4,5 | 32 | 2,5 | 5 | 175 | Porsiyon · Küçük 150 g, Porsiyon · Orta 175 g, Porsiyon · Büyük 200 g | TürKomp/TR ürün ort. |
| Kokoreç (Ekmek Arası) | Hazır | 280 | 15 | 18 | 17 | 1 | 200 | Porsiyon · Çeyrek 150 g, Porsiyon · Yarım 250 g | TürKomp/TR ürün ort. |
| Tantuni Dürüm | Hazır | 230 | 14 | 22 | 10 | 1,5 | 250 | 1 Adet 250 g | TürKomp/TR ürün ort. |
| Kumpir (Karışık) | Hazır | 165 | 5 | 20 | 7,5 | 2 | 450 | 1 Adet 450 g | TürKomp/TR ürün ort. |
| Islak Hamburger | Hazır | 260 | 10 | 30 | 11 | 1,3 | 100 | 1 Adet 100 g | TürKomp/TR ürün ort. |
| Tavuklu Nohutlu Pilav (Sokak Usulü) | Hazır | 175 | 7 | 24 | 6 | 1,6 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fındık Lahmacun | Hazır | 242 | 11 | 30 | 9 | 1,6 | 40 | 1 Adet 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Etli Ekmek (Konya) | Hazır | 255 | 12 | 30 | 10 | 1,6 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bıçakarası (Konya) | Hazır | 255 | 12 | 30 | 10 | 1,5 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Döner (Porsiyon, Lavaşsız) | Hazır | 182 | 20 | 3 | 10 | 0,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Et Döner (Porsiyon, Lavaşsız) | Hazır | 233 | 18 | 2 | 17 | 0,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tombik Döner (Et) | Hazır | 260 | 13 | 28 | 11 | 1,5 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tombik Döner (Tavuk) | Hazır | 237 | 13 | 29 | 8 | 1,5 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk İskender | Hazır | 181 | 13 | 10 | 10 | 0,6 | 400 | 1 Porsiyon 400 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Midye Dolma | Hazır | 166 | 4 | 22 | 7 | 0,6 | 20 | 1 Adet 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Midye Tava | Hazır | 253 | 10 | 20 | 15 | 0,8 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kokoreç (Porsiyon, Ekmeksiz) | Hazır | 288 | 16 | 2 | 24 | 0,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kelle Söğüş | Hazır | 205 | 17 | 0,5 | 15 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çiğ Köfte (Marul Dürüm, Limonlu) | Hazır | 123 | 4 | 22 | 3 | 4 | 180 | 1 Adet 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İçli Köfte (Haşlama) | Hazır | 189 | 8 | 25 | 7 | 3 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İçli Köfte (Kızartma) | Hazır | 248 | 8 | 24 | 14 | 3 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Açma (Zeytinli) | Hazır | 380 | 7 | 44 | 20 | 1,8 | 85 | 1 Adet 85 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Açma (Kaşarlı) | Hazır | 381 | 9 | 42 | 20 | 1,5 | 85 | 1 Adet 85 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Açma (Çikolatalı) | Hazır | 420 | 6,5 | 50 | 22 | 2 | 85 | 1 Adet 85 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pizza (Margarita) | Hazır | 250 | 11 | 30 | 10 | 1,8 | 80 | Dilim · İnce Hamur 80 g, Dilim · Kalın Hamur 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pizza (Vejetaryen) | Hazır | 233 | 10 | 29 | 9 | 2,2 | 80 | Dilim · İnce Hamur 80 g, Dilim · Kalın Hamur 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pizza (Sucuklu) | Hazır | 274 | 12 | 28 | 13 | 1,6 | 80 | Dilim · İnce Hamur 80 g, Dilim · Kalın Hamur 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pizza (Ton Balıklı) | Hazır | 242 | 13 | 28 | 9 | 1,6 | 80 | Dilim · İnce Hamur 80 g, Dilim · Kalın Hamur 125 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tantuni (Porsiyon, Yoğurtlu) | Hazır | 201 | 14 | 12 | 11 | 0,8 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Adana Dürüm | Hazır | 267 | 12 | 24 | 14 | 1,4 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Urfa Dürüm | Hazır | 258 | 12 | 24 | 13 | 1,4 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Şiş Dürüm | Hazır | 212 | 14 | 24 | 7 | 1,4 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ciğer Dürüm | Hazır | 230 | 13 | 25 | 9 | 1,4 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Burrito (Tavuklu) | Hazır | 194 | 10 | 24 | 7 | 2,5 | 280 | 1 Adet 280 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Burrito (Etli) | Hazır | 208 | 10 | 23 | 9 | 2,5 | 280 | 1 Adet 280 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Quesadilla (Tavuklu) | Hazır | 257 | 14 | 24 | 12 | 1,6 | 200 | 1 Adet 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Quesadilla (Etli) | Hazır | 271 | 14 | 23 | 14 | 1,6 | 200 | 1 Adet 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Taco (Etli) | Hazır | 203 | 10 | 17 | 11 | 2,2 | 100 | 1 Adet 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Taco (Tavuklu) | Hazır | 180 | 11 | 17 | 8 | 2,2 | 100 | 1 Adet 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sushi (California Roll) | Hazır | 149 | 4 | 26 | 3,5 | 1,2 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sushi (Salmon Roll) | Hazır | 154 | 6 | 24 | 4 | 0,8 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sushi (Somon Nigiri) | Hazır | 159 | 8 | 24 | 3,5 | 0,3 | 35 | 1 Adet 35 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Noodle (Sebzeli) | Hazır | 147 | 4,5 | 22 | 5 | 1,8 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Noodle (Tavuklu) | Hazır | 154 | 8 | 20 | 5 | 1,5 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Falafel (Kızartma) | Hazır | 332 | 13,3 | 31,8 | 17,8 | 4,5 | 20 | 1 Adet 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Falafel (Fırın) | Hazır | 228 | 12 | 30 | 8 | 6 | 20 | 1 Adet 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Soğan Halkası (Kızartma) | Hazır | 334 | 4 | 38 | 19 | 2,4 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mozzarella Sticks | Hazır | 316 | 14 | 25 | 18 | 1,2 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patates Kroket | Hazır | 224 | 3 | 25 | 13 | 2,3 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sosisli Sandviç (Hot Dog) | Hazır | 264 | 10 | 25 | 14 | 1,2 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kumru (İzmir) | Hazır | 279 | 13 | 26 | 14 | 1,4 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Goralı | Hazır | 251 | 10 | 22 | 14 | 1,5 | 350 | 1 Adet 350 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Burger | Hazır | 235 | 13 | 24 | 10 | 1,4 | 180 | 1 Adet 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuklu Wrap | Hazır | 204 | 12 | 22 | 8 | 2 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Paketli Atıştırmalık & Pastane (45)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Patates Cipsi | Hazır | 536 | 7 | 53 | 34 | 4,4 | 40 | Paket · Küçük Paket 40 g, Paket · Büyük Paket 110 g | USDA SR Legacy |
| Gofret (Çikolatalı) | Hazır | 520 | 6 | 62 | 28 | 2 | 36 | 1 Adet 36 g | TürKomp/TR ürün ort. |
| Çikolatalı Bisküvi | Hazır | 480 | 6 | 66 | 21 | 2,5 | 30 | 1 Adet 12 g | TürKomp/TR ürün ort. |
| Kek (Paketli) | Hazır | 400 | 5 | 55 | 18 | 1,2 | 40 | 1 Adet 40 g | TürKomp/TR ürün ort. |
| Jelibon | Hazır | 343 | 6,9 | 77 | 0,2 | 0 | 40 | 1 Paket 40 g | USDA SR Legacy |
| Baklava (Fıstıklı) | Hazır | 428 | 6,5 | 50 | 23 | 2 | 40 | 1 Dilim 40 g | TürKomp/TR ürün ort. |
| Sütlaç | Hazır | 130 | 3,5 | 22 | 3 | 0,1 | 180 | 1 Porsiyon 180 g | TürKomp/TR ürün ort. |
| Kola | Hazır | 42 | 0 | 10,6 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Bardak 200 ml | USDA SR Legacy |
| Gazoz | Hazır | 40 | 0 | 10 | 0 | 0 | 250 | 1 Şişe 250 ml | TürKomp/TR ürün ort. |
| Soğuk Çay (Şekerli) | Hazır | 30 | 0 | 7,5 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Şişe 500 ml | TürKomp/TR ürün ort. |
| Enerji İçeceği | Hazır | 45 | 0 | 11 | 0 | 0 | 250 | 1 Kutu 250 ml | USDA SR Legacy |
| Poğaça (Peynirli) | Hazır | 380 | 8 | 45 | 18 | 1,5 | 70 | 1 Adet 70 g | TürKomp/TR ürün ort. |
| Açma | Hazır | 360 | 7,5 | 45 | 16 | 1,5 | 80 | 1 Adet 80 g | TürKomp/TR ürün ort. |
| Börek (Peynirli) | Hazır | 280 | 9 | 25 | 16 | 1 | 150 | 1 Porsiyon 150 g | TürKomp/TR ürün ort. |
| Kruvasan (Sade) | Hazır | 406 | 8,2 | 45,8 | 21 | 2,6 | 60 | 1 Adet 60 g | USDA SR Legacy |
| Waffle (Soslu, Meyveli) | Hazır | 320 | 6 | 40 | 15 | 1,5 | 250 | 1 Porsiyon 250 g | TürKomp/TR ürün ort. |
| Sütlü Çikolata | Hazır | 530 | 7,6 | 59 | 30 | 3,4 | 6 | Adet · Kare 6 g, 1 Paket 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Beyaz Çikolata | Hazır | 547 | 5,9 | 59 | 32 | 0,2 | 6 | Adet · Kare 6 g, 1 Paket 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bitter Çikolata (%55) | Hazır | 516 | 5,5 | 55 | 32 | 7 | 6 | Adet · Kare 6 g, 1 Paket 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bitter Çikolata (%60) | Hazır | 522 | 6 | 48 | 36 | 9 | 6 | Adet · Kare 6 g, 1 Paket 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bitter Çikolata (%90) | Hazır | 563 | 10 | 14 | 55 | 14 | 6 | Adet · Kare 6 g, 1 Paket 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fındıklı Çikolata | Hazır | 556 | 8 | 52 | 36 | 4 | 6 | Adet · Kare 6 g, 1 Paket 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Antep Fıstıklı Çikolata | Hazır | 540 | 8 | 50 | 35 | 3,5 | 6 | Adet · Kare 6 g, 1 Paket 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karamelli Fıstıklı Bar (Snickers vb.) | Hazır | 486 | 9,6 | 59 | 24 | 2 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çikolata Kaplı Bisküvi Bar (Twix vb.) | Hazır | 488 | 4,8 | 64 | 24 | 1,4 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kraker (Peynirli) | Hazır | 482 | 10 | 60 | 23 | 2,5 | 40 | 1 Paket 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kraker (Susamlı) | Hazır | 470 | 10 | 64 | 20 | 3 | 40 | 1 Paket 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kraker (Tuzlu) | Hazır | 438 | 9 | 68 | 15 | 2,6 | 40 | 1 Paket 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mısır Cipsi (Tortilla) | Hazır | 486 | 7 | 63 | 24 | 5 | 40 | Paket · Küçük 40 g, Paket · Büyük 110 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fırınlanmış Patates Cipsi | Hazır | 438 | 6,5 | 72 | 15 | 5,5 | 40 | 1 Paket 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Nohut Cipsi | Hazır | 420 | 13 | 60 | 16 | 8 | 40 | 1 Paket 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mercimek Cipsi | Hazır | 417 | 14 | 60 | 15 | 7 | 40 | 1 Paket 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tuzlu Fıstık | Hazır | 598 | 25 | 16 | 50 | 8 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Soslu Mısır (Çerez) | Hazır | 439 | 9 | 70 | 15 | 6 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karışık Kuruyemiş (Tuzlu) | Hazır | 614 | 18 | 22 | 52 | 7 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hurmalı Kuruyemiş Bar (Şekersiz) | Hazır | 426 | 8 | 52 | 22 | 6 | 35 | 1 Adet 35 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaf Bar | Hazır | 394 | 6 | 64 | 14 | 6 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Müsli Bar (Meyveli) | Hazır | 390 | 5 | 68 | 12 | 5 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hurma Topları (Energy Balls) | Hazır | 414 | 7 | 55 | 20 | 7 | 20 | 1 Adet 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Marshmallow | Hazır | 333 | 1,8 | 81 | 0,2 | 0,1 | 7 | 1 Adet 7 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pamuk Şeker | Hazır | 400 | 0 | 100 | 0 | 0 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Akide Şekeri | Hazır | 392 | 0 | 98 | 0 | 0 | 5 | 1 Adet 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dondurulmuş Meyve Barı | Hazır | 103 | 0,5 | 25 | 0,2 | 0,5 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Petibör Bisküvi | Hazır | 423 | 7 | 73 | 12 | 2,3 | 6 | 1 Adet 6 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kremalı Bisküvi | Hazır | 469 | 5 | 68 | 20 | 1,5 | 12 | 1 Adet 12 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Alkollü İçecekler (25)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Rakı (%45) | Hazır | 248 | 0 | 0 | 0 | 0 | 45 | Kadeh · Tek 45 ml, Kadeh · Duble 90 ml | USDA SR Legacy |
| Bira (%5) | Hazır | 43 | 0,5 | 3,6 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Şişe 500 ml | USDA SR Legacy |
| Kırmızı Şarap | Hazır | 85 | 0 | 2,6 | 0 | 0 | 150 | 1 Kadeh 150 ml | USDA SR Legacy |
| Beyaz Şarap | Hazır | 82 | 0 | 2,6 | 0 | 0 | 150 | 1 Kadeh 150 ml | USDA SR Legacy |
| Viski (%40) | Hazır | 222 | 0 | 0 | 0 | 0 | 45 | Kadeh · Tek 45 ml | USDA SR Legacy |
| Votka (%40) | Hazır | 222 | 0 | 0 | 0 | 0 | 45 | Kadeh · Tek 45 ml | USDA SR Legacy |
| Cin (%40) | Hazır | 222 | 0 | 0 | 0 | 0 | 45 | Kadeh · Tek 45 ml | USDA SR Legacy |
| Bira (Light) | Hazır | 29 | 0,2 | 2 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Buğday Birası | Hazır | 48 | 0,5 | 4 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| IPA Bira | Hazır | 60 | 0,5 | 5 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Siyah Bira (Stout) | Hazır | 50 | 0,5 | 5 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Rose Şarap | Hazır | 72 | 0,1 | 1,7 | 0 | 0 | 150 | 1 Kadeh 150 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Şampanya | Hazır | 76 | 0,2 | 1,5 | 0 | 0 | 120 | 1 Kadeh 120 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Prosecco | Hazır | 70 | 0,1 | 1,5 | 0 | 0 | 120 | 1 Kadeh 120 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Tekila | Hazır | 231 | 0 | 0 | 0 | 0 | 40 | Kadeh · Shot 40 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Rom (Beyaz) | Hazır | 231 | 0 | 0 | 0 | 0 | 45 | Kadeh · Tek 45 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Rom (Koyu) | Hazır | 231 | 0 | 0 | 0 | 0 | 45 | Kadeh · Tek 45 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kahve Likörü | Hazır | 336 | 0 | 47 | 0,2 | 0 | 45 | Kadeh · Tek 45 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Portakal Likörü | Hazır | 320 | 0 | 30 | 0 | 0 | 45 | Kadeh · Tek 45 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Krema Likörü | Hazır | 327 | 2,8 | 20 | 15,7 | 0 | 45 | Kadeh · Tek 45 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Mojito | Hazır | 80 | 0 | 9 | 0 | 0 | 300 | 1 Bardak 300 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Margarita (Kokteyl) | Hazır | 150 | 0,1 | 11 | 0,1 | 0 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Cin Tonik | Hazır | 75 | 0 | 6 | 0 | 0 | 300 | 1 Bardak 300 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Aperol Spritz | Hazır | 70 | 0 | 7 | 0 | 0 | 250 | 1 Kadeh 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Sangria | Hazır | 85 | 0,1 | 9 | 0 | 0 | 250 | 1 Bardak 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |

## Sos & Çeşni (50)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Nar Ekşisi | Hazır | 280 | 0,5 | 70 | 0 | 0,5 | 10 | — | TürKomp/TR ürün ort. |
| Elma Sirkesi | Hazır | 21 | 0 | 0,9 | 0 | 0 | 15 | — | USDA SR Legacy |
| Mayonez | Hazır | 680 | 1 | 0,6 | 75 | 0 | 14 | Kaşık · Tatlı Kaşığı 5 g, Kaşık · Yemek Kaşığı 14 g | USDA SR Legacy |
| Krema (Sıvı, %35) | Hazır | 340 | 2 | 2,8 | 36 | 0 | 15 | Kaşık · Tatlı Kaşığı 5 g, Kaşık · Yemek Kaşığı 15 g | USDA SR Legacy |
| Ketçap | Hazır | 101 | 1 | 27 | 0,1 | 0,3 | 17 | Kaşık · Tatlı Kaşığı 6 g, Kaşık · Yemek Kaşığı 17 g | USDA SR Legacy |
| Barbekü Sos | Hazır | 172 | 0,8 | 41 | 0,6 | 0,9 | 17 | Kaşık · Tatlı Kaşığı 6 g, Kaşık · Yemek Kaşığı 17 g | USDA SR Legacy |
| Ranch Sos | Hazır | 430 | 1,3 | 6 | 44 | 0 | 15 | Kaşık · Tatlı Kaşığı 5 g, Kaşık · Yemek Kaşığı 15 g | USDA SR Legacy |
| Nar Ekşisi Sosu (Glikozlu) | Hazır | 250 | 0,2 | 62 | 0 | 0 | 15 | Kaşık · Tatlı Kaşığı 5 g, Kaşık · Yemek Kaşığı 15 g | TürKomp/TR ürün ort. |
| Acuka (Kahvaltılık Sos) | Hazır | 182 | 3,5 | 12 | 14 | 3 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Siyah Zeytin Ezmesi | Hazır | 294 | 1,8 | 6 | 30 | 3,5 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yeşil Zeytin Ezmesi | Hazır | 235 | 1,2 | 5 | 24 | 3 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Balzamik Sirke | Hazır | 70 | 0,5 | 17 | 0 | 0 | 15 | 1 Kaşık 15 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Üzüm Sirkesi | Hazır | 2 | 0 | 0,6 | 0 | 0 | 15 | 1 Kaşık 15 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Alıç Sirkesi | Hazır | 4 | 0 | 1 | 0 | 0 | 15 | 1 Kaşık 15 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Limon Suyu (Taze Sıkılmış) | Hazır | 30 | 0,4 | 6,9 | 0,2 | 0,3 | 15 | 1 Kaşık 15 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Hardal (Sarı) | Hazır | 66 | 3,7 | 5,8 | 4 | 4 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dijon Hardal | Hazır | 120 | 5 | 4 | 10 | 3 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Soya Sosu (Klasik) | Hazır | 51 | 8 | 5 | 0,1 | 0,8 | 15 | 1 Kaşık 15 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Soya Sosu (Az Tuzlu) | Hazır | 62 | 8 | 8 | 0 | 0,8 | 15 | 1 Kaşık 15 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Teriyaki Sos | Hazır | 88 | 6 | 16 | 0 | 0,1 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sweet Chili Sos | Hazır | 202 | 0,4 | 50 | 0,3 | 1 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Acı Sos (Tabasco) | Hazır | 14 | 1,3 | 0,8 | 0,8 | 0,6 | 5 | 1 Kaşık 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sriracha Sos | Hazır | 89 | 2 | 19 | 1 | 2,2 | 10 | 1 Kaşık 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pesto Sos (Fesleğenli) | Hazır | 446 | 5 | 6 | 45 | 1,5 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sezar Sos | Hazır | 474 | 2 | 4 | 50 | 0 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bin Ada Sosu | Hazır | 377 | 1 | 15 | 35 | 0,8 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ballı Hardal Sos | Hazır | 374 | 1,5 | 25 | 30 | 1 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Guacamole | Hazır | 162 | 2 | 8,5 | 14,7 | 6 | 50 | 1 Porsiyon 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Salsa Sos (Domatesli) | Hazır | 31 | 1,5 | 6,6 | 0,2 | 1,8 | 30 | 1 Kaşık 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Biber Salçası (Tatlı) | Hazır | 61 | 2,5 | 13 | 0,5 | 3 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Biber Salçası (Acı) | Hazır | 61 | 2,5 | 13 | 0,5 | 3 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindistan Cevizi Kreması (Konserve) | Hazır | 349 | 3,6 | 6,7 | 34,7 | 2,2 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuru Maya | Hazır | 338 | 40 | 41 | 7,6 | 27 | 10 | 1 Paket 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabartma Tozu | Hazır | 112 | 0 | 28 | 0 | 0,2 | 10 | 1 Paket 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Vanilin (Şekerli) | Hazır | 396 | 0 | 99 | 0 | 0 | 5 | 1 Paket 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tarçın (Toz) | Hazır | 245 | 4 | 81 | 1,2 | 53 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zerdeçal (Toz) | Hazır | 291 | 9,7 | 67 | 3,3 | 22,7 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zencefil (Toz) | Hazır | 334 | 9 | 72 | 4,2 | 14 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kimyon | Hazır | 425 | 18 | 44 | 22 | 10,5 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karabiber | Hazır | 276 | 10 | 64 | 3,3 | 25 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sumak | Hazır | 287 | 4 | 60 | 9 | 25 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pul Biber | Hazır | 320 | 12 | 50 | 14 | 27 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kırmızı Toz Biber | Hazır | 282 | 14,1 | 54 | 12,9 | 34,9 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İsot (Urfa Biberi) | Hazır | 320 | 12 | 50 | 14 | 27 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kekik (Kuru) | Hazır | 276 | 9,1 | 63,9 | 7,4 | 37 | 1 | 1 Kaşık 1 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Nane (Kuru) | Hazır | 285 | 19,9 | 52 | 6 | 29,8 | 1 | 1 Kaşık 1 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Köri (Toz) | Hazır | 325 | 14,3 | 55,8 | 14 | 53,2 | 2 | 1 Kaşık 2 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karanfil (Toz) | Hazır | 274 | 6 | 65,5 | 13 | 33,9 | 1 | 1 Kaşık 1 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Muskat (Hindistan Cevizi Tozu) | Hazır | 525 | 5,8 | 49,3 | 36,3 | 20,8 | 1 | 1 Kaşık 1 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Vanilya (Toz Vanilin) | Hazır | 395 | 0 | 98,8 | 0,1 | 0 | 5 | 1 Kaşık 5 g | TürKomp / USDA / Türkiye ürün ortalaması |

## İçecekler (77)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Filtre Kahve (Sade) | Hazır | 1 | 0,1 | 0 | 0 | 0 | 200 | Bardak · Küçük 200 ml, Bardak · Orta 300 ml, Bardak · Büyük 400 ml | USDA SR Legacy |
| Türk Kahvesi (Sade) | Hazır | 2 | 0,1 | 0,3 | 0 | 0 | 70 | 1 Fincan 70 ml | TürKomp/TR ürün ort. |
| Maden Suyu (Şekersiz) | Hazır | 0 | 0 | 0 | 0 | 0 | 200 | 1 Şişe 200 ml | USDA SR Legacy |
| Mocha (Sütlü, Şuruplu) | Hazır | 75 | 2,8 | 10 | 2,6 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | USDA FNDDS |
| Frappuccino (Kremalı) | Hazır | 95 | 1,8 | 15 | 3,2 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | USDA FNDDS |
| Şuruplu Latte | Hazır | 65 | 2,9 | 8,5 | 2,1 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | USDA FNDDS |
| Siyah Çay (Şekersiz) | Hazır | 1 | 0 | 0,3 | 0 | 0 | 100 | 1 Bardak 100 ml, 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Siyah Çay (1 Kesme Şekerli) | Hazır | 14 | 0 | 3,5 | 0 | 0 | 100 | 1 Bardak 100 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Yeşil Çay (Şekersiz) | Hazır | 1 | 0 | 0,2 | 0 | 0 | 100 | 1 Bardak 100 ml, 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Beyaz Çay | Hazır | 1 | 0 | 0,2 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Oolong Çay | Hazır | 1 | 0 | 0,2 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Ihlamur Çayı | Hazır | 1 | 0 | 0,2 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Adaçayı | Hazır | 1 | 0 | 0,2 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Papatya Çayı | Hazır | 1 | 0 | 0,2 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Rezene Çayı | Hazır | 1 | 0 | 0,2 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kış Çayı | Hazır | 6 | 0 | 1,5 | 0 | 0,1 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Mate Çayı | Hazır | 1 | 0 | 0,3 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Matcha (Sade) | Hazır | 3 | 0,3 | 0,4 | 0,1 | 0,4 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Matcha Latte (Yarım Yağlı Süt) | Hazır | 44 | 3 | 4,8 | 1,4 | 0,1 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Matcha Latte (Yulaf Sütü) | Hazır | 41 | 0,9 | 6,5 | 1,4 | 0,8 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Matcha Latte (Badem Sütü) | Hazır | 14 | 0,5 | 1 | 1 | 0,4 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Espresso | Hazır | 9 | 0,1 | 1,7 | 0,2 | 0 | 30 | Fincan · Single 30 ml, Fincan · Double 60 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Americano | Hazır | 2 | 0,1 | 0,4 | 0 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Iced Americano (Şekersiz) | Hazır | 2 | 0,1 | 0,3 | 0 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Türk Kahvesi (Az Şekerli) | Hazır | 16 | 0,1 | 3,8 | 0 | 0 | 70 | 1 Fincan 70 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Türk Kahvesi (Orta Şekerli) | Hazır | 30 | 0,1 | 7,5 | 0 | 0 | 70 | 1 Fincan 70 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Türk Kahvesi (Şekerli) | Hazır | 42 | 0,1 | 10,5 | 0 | 0 | 70 | 1 Fincan 70 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Türk Kahvesi (Sütlü) | Hazır | 61 | 3,2 | 5 | 3,1 | 0 | 70 | 1 Fincan 70 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Dibek Kahvesi | Hazır | 17 | 0,5 | 2 | 0,8 | 0,3 | 70 | 1 Fincan 70 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Menengiç Kahvesi (Sütlü) | Hazır | 88 | 3 | 8 | 5 | 0,5 | 100 | 1 Fincan 100 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Hazır Kahve (3'ü 1 Arada) | Hazır | 52 | 0,6 | 7,5 | 2,2 | 0 | 165 | 1 Fincan 165 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Hazır Kahve (2'si 1 Arada) | Hazır | 38 | 0,5 | 4,5 | 2 | 0 | 165 | 1 Fincan 165 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Granül Kahve (Sade, Hazırlanmış) | Hazır | 2 | 0,2 | 0,4 | 0 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Caffè Latte (Tam Yağlı Süt) | Hazır | 50 | 2,6 | 4 | 2,6 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Caffè Latte (Yarım Yağlı Süt) | Hazır | 38 | 2,7 | 4,1 | 1,2 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Caffè Latte (Yağsız Süt) | Hazır | 29 | 2,8 | 4,2 | 0,1 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Caffè Latte (Badem Sütü) | Hazır | 12 | 0,4 | 0,6 | 0,9 | 0,2 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Caffè Latte (Yulaf Sütü) | Hazır | 34 | 0,8 | 5,4 | 1,2 | 0,6 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Caffè Latte (Laktozsuz Süt) | Hazır | 39 | 2,7 | 4 | 1,3 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Iced Latte (Şekersiz) | Hazır | 35 | 1,8 | 2,8 | 1,8 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Cappuccino (Şekersiz) | Hazır | 40 | 2,2 | 3,4 | 1,9 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Flat White (Şekersiz) | Hazır | 48 | 2,6 | 4 | 2,4 | 0 | 180 | 1 Bardak 180 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Cortado (Şekersiz) | Hazır | 46 | 2,5 | 3,5 | 2,4 | 0 | 120 | 1 Bardak 120 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Macchiato (Espresso) | Hazır | 16 | 0,8 | 1,4 | 0,8 | 0 | 40 | 1 Fincan 40 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Caramel Macchiato | Hazır | 65 | 2,4 | 10 | 1,7 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| White Chocolate Mocha (Kremalı) | Hazır | 103 | 2,8 | 14 | 4 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| White Chocolate Mocha (Kremasız) | Hazır | 87 | 2,8 | 13,5 | 2,4 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Pumpkin Spice Latte | Hazır | 88 | 2,6 | 13 | 2,8 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Chai Tea Latte | Hazır | 62 | 1,8 | 11 | 1,2 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Cold Brew (Sade) | Hazır | 0 | 0,1 | 0 | 0 | 0 | 350 | Bardak · Küçük 250 ml, Bardak · Orta 350 ml, Bardak · Büyük 470 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Sıcak Çikolata (Sütlü) | Hazır | 84 | 3,2 | 11 | 3,2 | 0,6 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Salep (Tarçınlı, Sütlü) | Hazır | 92 | 3,2 | 13 | 3 | 0,1 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Salep (Şekersiz, Diyet) | Hazır | 50 | 3,3 | 6 | 1,5 | 0,2 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Boza (Tarçınlı ve Leblebili) | Hazır | 95 | 1,2 | 22 | 0,3 | 0,4 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Sıcak Süt (Ballı) | Hazır | 75 | 3 | 9 | 3 | 0 | 250 | 1 Kupa 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kola Zero (Şekersiz) | Hazır | 0 | 0 | 0 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Şekersiz Gazoz | Hazır | 0 | 0 | 0 | 0 | 0 | 330 | 1 Kutu 330 ml, 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Meyveli Maden Suyu (Şekerli) | Hazır | 24 | 0 | 6 | 0 | 0 | 200 | 1 Şişe 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Şalgam Suyu (Acılı) | Hazır | 7 | 0,3 | 1,5 | 0 | 0,2 | 200 | 1 Bardak 200 ml, 1 Şişe 300 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Şalgam Suyu (Acısız) | Hazır | 7 | 0,3 | 1,5 | 0 | 0,2 | 200 | 1 Bardak 200 ml, 1 Şişe 300 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Sıkılmış Portakal Suyu | Hazır | 46 | 0,7 | 10,4 | 0,2 | 0,2 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Sıkılmış Nar Suyu | Hazır | 55 | 0,2 | 13 | 0,3 | 0,1 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Sıkılmış Elma Suyu | Hazır | 46 | 0,1 | 11,3 | 0,1 | 0,2 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Sıkılmış Havuç Suyu | Hazır | 41 | 0,9 | 9,3 | 0,2 | 0,8 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Sıkılmış Greyfurt Suyu | Hazır | 40 | 0,5 | 9,2 | 0,1 | 0,1 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Meyve Suyu (Paketli, %100) | Hazır | 46 | 0,3 | 11 | 0,1 | 0,2 | 200 | 1 Kutu 200 ml, 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Meyve Nektarı (Şekerli) | Hazır | 53 | 0,2 | 13 | 0,1 | 0,2 | 200 | 1 Kutu 200 ml, 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Smoothie (Muzlu Çilekli) | Hazır | 60 | 1 | 14 | 0,3 | 1,5 | 300 | 1 Bardak 300 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Milkshake (Çikolatalı) | Hazır | 130 | 3,5 | 18 | 5 | 0,5 | 350 | 1 Bardak 350 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Limonata (Ev Yapımı, Şekerli) | Hazır | 42 | 0,1 | 10,5 | 0 | 0,1 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Limonata (Şekersiz, Stevialı) | Hazır | 5 | 0,1 | 1,2 | 0 | 0,1 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Reyhan Şerbeti | Hazır | 48 | 0,1 | 12 | 0 | 0 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kızılcık Şerbeti | Hazır | 50 | 0,1 | 12,5 | 0 | 0,1 | 200 | 1 Bardak 200 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kombucha (Sade) | Hazır | 12 | 0 | 3 | 0 | 0 | 250 | 1 Şişe 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kombucha (Meyveli) | Hazır | 18 | 0 | 4,5 | 0 | 0 | 250 | 1 Şişe 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindistan Cevizi Suyu | Hazır | 17 | 0,7 | 3,7 | 0,2 | 1,1 | 330 | 1 Kutu 330 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| İzotonik Sporcu İçeceği | Hazır | 24 | 0 | 6 | 0 | 0 | 500 | 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |

## Takviye Bazlı (2)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Whey Protein Tozu (Sade) | Hazır | 380 | 78 | 7 | 5 | 0 | 30 | — | TürKomp/TR ürün ort. |
| Omega-3 Balık Yağı (Kapsül) | Hazır | 900 | 0 | 0 | 100 | 0 | 1 | 1 Adet 1 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Çorbalar (26)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Mercimek Çorbası (Süzme) | Hazır | 63 | 3,4 | 9 | 1,8 | 1,6 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Ezogelin Çorbası | Hazır | 64 | 3 | 9,5 | 1,9 | 1,8 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Tarhana Çorbası (Ev Yapımı) | Hazır | 55 | 2 | 8 | 1,8 | 0,6 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Yayla Çorbası (Yoğurtlu) | Hazır | 55 | 2,4 | 6,5 | 2,2 | 0,2 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Suyu Çorba (Şehriyeli) | Hazır | 44 | 3 | 5,5 | 1,2 | 0,3 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Domates Çorbası (Sütlü, Kremasız) | Hazır | 50 | 1,8 | 6,5 | 2 | 0,8 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Domates Çorbası (Kaşarlı) | Hazır | 65 | 3 | 6,5 | 3,2 | 0,8 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Şehriye Çorbası (Domatesli) | Hazır | 49 | 1,6 | 7,5 | 1,5 | 0,5 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Brokoli Çorbası (Sütlü, Kremasız) | Hazır | 45 | 2,2 | 5 | 2 | 1 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Mantar Çorbası (Kremalı) | Hazır | 64 | 1,8 | 5,5 | 4 | 0,6 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Balkabağı Çorbası | Hazır | 46 | 1 | 7 | 1,8 | 1 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Sebze Çorbası (Karışık) | Hazır | 37 | 1,2 | 6 | 1,2 | 1,3 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| İşkembe Çorbası | Hazır | 59 | 4,5 | 3,5 | 3 | 0,1 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kelle Paça Çorbası | Hazır | 65 | 5,5 | 3 | 3,5 | 0,1 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Beyran Çorbası | Hazır | 83 | 5,5 | 6,5 | 4 | 0,3 | 300 | 1 Kase 300 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Yuvalama Çorbası | Hazır | 72 | 4,5 | 7 | 3 | 0,5 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Lebeniye Çorbası | Hazır | 61 | 3,5 | 6,5 | 2,5 | 0,6 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Tutmaç Çorbası | Hazır | 63 | 3,2 | 8 | 2,2 | 1 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Erişteli Yeşil Mercimek Çorbası | Hazır | 66 | 3,6 | 10,5 | 1,6 | 2,2 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Düğün Çorbası | Hazır | 59 | 4 | 4,5 | 2,8 | 0,2 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Toyga Çorbası | Hazır | 58 | 2,8 | 7 | 2,2 | 0,6 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Soğuk Ayran Aşı Çorbası | Hazır | 45 | 2,6 | 6 | 1,4 | 0,8 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Balık Çorbası | Hazır | 48 | 4,5 | 4 | 1,6 | 0,4 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kremalı Tavuk Çorbası | Hazır | 68 | 3,5 | 5 | 3,8 | 0,2 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kara Lahana Çorbası | Hazır | 57 | 2,8 | 7 | 2,5 | 2,2 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Hazır Paket Çorba (Hazırlanmış, Ortalama) | Hazır | 36 | 1 | 6 | 1 | 0,4 | 250 | 1 Kase 250 ml | TürKomp / USDA / Türkiye ürün ortalaması |

## Et, Tavuk & Balık Yemekleri (76)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Izgara Dana Köfte | Hazır | 222 | 18 | 4 | 15 | 0,3 | 25 | 1 Adet 25 g, 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İnegöl Köfte | Hazır | 242 | 17 | 3 | 18 | 0,2 | 20 | 1 Adet 20 g, 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kasap Köfte | Hazır | 240 | 17 | 5 | 17 | 0,3 | 30 | 1 Adet 30 g, 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kadınbudu Köfte | Hazır | 239 | 14 | 10 | 16 | 0,3 | 60 | 1 Adet 60 g, 1 Porsiyon 240 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İzmir Köfte (Sulu) | Hazır | 134 | 8 | 8 | 8 | 1,2 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ekşili Köfte | Hazır | 89 | 6,5 | 6 | 4,5 | 0,8 | 300 | 1 Kase 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sulu Köfte (Sebzeli) | Hazır | 86 | 6 | 7 | 4 | 1 | 300 | 1 Kase 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hasanpaşa Köfte | Hazır | 164 | 10 | 9 | 10 | 0,8 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dalyan Köfte | Hazır | 187 | 13 | 7 | 12 | 0,6 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fellah Köftesi | Hazır | 142 | 4,5 | 22 | 4,5 | 2,5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fırın Köfte Patates | Hazır | 146 | 9 | 10 | 8 | 1,2 | 350 | 1 Porsiyon 350 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dana Kavurma | Hazır | 304 | 26 | 0,5 | 22 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sac Kavurma (Dana) | Hazır | 203 | 18 | 4 | 13 | 0,8 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Kavurma | Hazır | 185 | 22 | 2 | 10 | 0,4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Et Sote (Sebzeli) | Hazır | 125 | 12 | 4 | 7 | 1 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tas Kebabı | Hazır | 134 | 11 | 5 | 8 | 1 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Orman Kebabı | Hazır | 128 | 10 | 7 | 7 | 1,5 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hünkar Beğendi | Hazır | 169 | 9 | 7 | 12 | 1,3 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Alinazik Kebabı | Hazır | 147 | 10 | 5 | 10 | 1,4 | 280 | 1 Porsiyon 280 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çökertme Kebabı | Hazır | 207 | 10 | 13 | 13 | 1 | 350 | 1 Porsiyon 350 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patlıcanlı Kebap | Hazır | 199 | 12 | 5 | 15 | 1,8 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Adana Kebap (Porsiyon, Lavaşsız) | Hazır | 273 | 17 | 2 | 22 | 0,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Urfa Kebap (Porsiyon, Lavaşsız) | Hazır | 264 | 17 | 2 | 21 | 0,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İskender Kebap (Tam Porsiyon) | Hazır | 195 | 12 | 10 | 12 | 0,6 | 400 | 1 Porsiyon 400 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Beyti Sarma | Hazır | 246 | 13 | 15 | 15 | 0,7 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu Şiş Kebap | Hazır | 226 | 24 | 1 | 14 | 0,2 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dana Şiş Kebap | Hazır | 189 | 26 | 1 | 9 | 0,2 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ciğer Şiş | Hazır | 185 | 22 | 4 | 9 | 0,2 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Arnavut Ciğeri | Hazır | 228 | 18 | 10 | 13 | 0,6 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ciğer Tava (Dana) | Hazır | 201 | 24 | 6 | 9 | 0,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu Tandır | Hazır | 271 | 25 | 0 | 19 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu İncik (Fırın) | Hazır | 212 | 22 | 2 | 13 | 0,3 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu Kapama | Hazır | 186 | 14 | 6 | 12 | 1 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu Güveç | Hazır | 169 | 13 | 5 | 11 | 1 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu Haşlama | Hazır | 135 | 14 | 2 | 8 | 0,4 | 300 | 1 Kase 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dana Haşlama (Sebzeli) | Hazır | 91 | 10 | 3 | 4,5 | 0,8 | 300 | 1 Kase 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuzu Pirzola (Izgara) (Pişmiş) | Pişmiş | 298 | 25 | 0 | 22 | 0 | 40 | 1 Adet 40 g, 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dana Antrikot (Izgara) (Pişmiş) | Pişmiş | 243 | 27 | 0 | 15 | 0 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dana Bonfile (Izgara) (Pişmiş) | Pişmiş | 188 | 29 | 0 | 8 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Biftek (Izgara) (Pişmiş) | Pişmiş | 211 | 28 | 0 | 11 | 0 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Göğsü (Izgara) (Pişmiş) | Pişmiş | 156 | 31 | 0 | 3,6 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Göğsü (Haşlama) (Pişmiş) | Pişmiş | 149 | 30 | 0 | 3,2 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Göğsü (Fırın, Baharatlı) (Pişmiş) | Pişmiş | 166 | 29 | 1,5 | 5 | 0,3 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk But (Izgara, Derisiz) (Pişmiş) | Pişmiş | 176 | 26 | 0 | 8 | 0 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Baget (Fırın) (Pişmiş) | Pişmiş | 185 | 26 | 0 | 9 | 0 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Kanat (Izgara) (Pişmiş) | Pişmiş | 225 | 27 | 0 | 13 | 0 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindi Göğsü (Izgara) (Pişmiş) | Pişmiş | 138 | 30 | 0 | 2 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Somon (Izgara) (Pişmiş) | Pişmiş | 208 | 25 | 0 | 12 | 0 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Levrek (Izgara) (Pişmiş) | Pişmiş | 123 | 24 | 0 | 3 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çupra (Izgara) (Pişmiş) | Pişmiş | 141 | 24 | 0 | 5 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Palamut (Izgara) (Pişmiş) | Pişmiş | 172 | 25 | 0 | 8 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Alabalık (Izgara) (Pişmiş) | Pişmiş | 159 | 24 | 0 | 7 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Uskumru (Izgara) (Pişmiş) | Pişmiş | 227 | 23 | 0 | 15 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sardalya (Izgara) (Pişmiş) | Pişmiş | 186 | 24 | 0 | 10 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Lüfer (Izgara) (Pişmiş) | Pişmiş | 181 | 25 | 0 | 9 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ton Balığı (Izgara) (Pişmiş) | Pişmiş | 174 | 30 | 0 | 6 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karides (Haşlanmış) (Pişmiş) | Pişmiş | 112 | 24 | 0,2 | 1,7 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Sote (Sebzeli) | Hazır | 115 | 14 | 4 | 5 | 1 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Köri Soslu Tavuk | Hazır | 151 | 15 | 5 | 8 | 0,6 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kremalı Mantarlı Tavuk | Hazır | 165 | 15 | 4 | 10 | 0,4 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Şiş (Izgara) | Hazır | 170 | 27 | 2 | 6 | 0,2 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Pirzola (Izgara, Derisiz) | Hazır | 176 | 26 | 0 | 8 | 0 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Pirzola (Izgara, Derili) | Hazır | 222 | 24 | 0 | 14 | 0 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Haşlama (Sebzeli) | Hazır | 90 | 12 | 3 | 3,5 | 0,6 | 300 | 1 Kase 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Fajita | Hazır | 140 | 15 | 7 | 6 | 1,2 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Şinitzel (Kızartma) | Hazır | 265 | 19 | 14 | 15 | 0,8 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuk Şinitzel (Fırın) | Hazır | 197 | 21 | 13 | 7 | 0,8 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hindi Sote | Hazır | 119 | 15 | 4 | 5 | 0,9 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hamsi Buğulama | Hazır | 160 | 18 | 2 | 9 | 0,4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hamsi Tava | Hazır | 251 | 18 | 9 | 16 | 0,4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İstavrit Tava | Hazır | 242 | 19 | 8 | 15 | 0,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Alabalık (Tereyağlı Tava) | Hazır | 204 | 22 | 2 | 12 | 0 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mezgit Tava | Hazır | 211 | 17 | 9 | 12 | 0,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dil Balığı (Tava) | Hazır | 193 | 18 | 8 | 10 | 0,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karides Güveç | Hazır | 171 | 13 | 3 | 12 | 0,4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kalamar Tava | Hazır | 218 | 15 | 15 | 11 | 0,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Sebze, Zeytinyağlı & Baklagil Yemekleri (53)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Kuru Fasulye Yemeği (Etli) | Hazır | 116 | 7,5 | 15 | 4 | 5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuru Fasulye Yemeği (Zeytinyağlı) | Hazır | 107 | 5,5 | 15 | 4 | 5,5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Nohut Yemeği (Etli) | Hazır | 122 | 7,5 | 15 | 4,5 | 4,5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Nohut Yemeği (Etsiz) | Hazır | 109 | 5,5 | 15 | 4 | 4,5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yeşil Mercimek Yemeği (Kıymalı) | Hazır | 110 | 7,5 | 13 | 4 | 4 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yeşil Mercimek Yemeği (Zeytinyağlı) | Hazır | 100 | 6 | 13 | 3,5 | 4 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Barbunya Pilaki (Zeytinyağlı) | Hazır | 113 | 5,5 | 15 | 4,5 | 5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Börülce | Hazır | 97 | 4 | 12 | 4,5 | 4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Taze Fasulye | Hazır | 71 | 1,8 | 7 | 4,5 | 2,5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kıymalı Taze Fasulye | Hazır | 84 | 5 | 7 | 4,5 | 2,4 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Kabak Yemeği | Hazır | 64 | 1,5 | 6 | 4 | 1,2 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Mücver (Fırın) | Hazır | 125 | 6 | 10 | 7 | 1,2 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Mücver (Kızartma) | Hazır | 185 | 5,5 | 12 | 13 | 1,1 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Kalye | Hazır | 72 | 1,5 | 6 | 5 | 1,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karnıyarık (Kıymalı) | Hazır | 137 | 6 | 7 | 10 | 2,3 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İmam Bayıldı (Zeytinyağlı) | Hazır | 114 | 1,5 | 8 | 9 | 2,5 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patlıcan Musakka (Kıymalı) | Hazır | 125 | 6 | 6 | 9 | 2 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patlıcan Oturtma | Hazır | 134 | 6 | 6 | 10 | 2 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patlıcan Kızartması | Hazır | 171 | 1,2 | 9 | 15 | 2,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Kızartması | Hazır | 136 | 1,5 | 6 | 12 | 1,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Biber Kızartması | Hazır | 133 | 1,2 | 6 | 12 | 1,8 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Güveç (Etli Türlü) | Hazır | 93 | 6 | 7 | 5 | 2 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Türlü | Hazır | 75 | 1,6 | 8 | 4,5 | 2,2 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kıymalı Ispanak Yemeği | Hazır | 79 | 5,5 | 5 | 4,5 | 2 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yumurtalı Ispanak Kavurma | Hazır | 99 | 6 | 4 | 7 | 2 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Pırasa | Hazır | 83 | 1,5 | 10 | 4,5 | 1,8 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Kereviz (Portakallı) | Hazır | 77 | 1,2 | 10 | 4 | 2 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Enginar | Hazır | 82 | 2,5 | 9 | 5 | 4,5 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Enginar (Garnitürlü) | Hazır | 96 | 3 | 12 | 5 | 4,5 | 200 | 1 Adet 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Bamya | Hazır | 71 | 2 | 7 | 4,5 | 3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Etli Bamya Yemeği | Hazır | 91 | 6 | 7 | 5 | 3 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Yaprak Sarma (Pirinçli) | Hazır | 166 | 2,8 | 22 | 8 | 2,5 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Etli Yaprak Sarma | Hazır | 148 | 7 | 13 | 8 | 2 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinyağlı Biber Dolması | Hazır | 132 | 2,5 | 18 | 6 | 1,8 | 120 | 1 Adet 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Etli Biber Dolması | Hazır | 123 | 7 | 11 | 6 | 1,3 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Lahana Sarması (Zeytinyağlı) | Hazır | 117 | 2,2 | 17 | 5 | 2,2 | 40 | 1 Adet 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Lahana Sarması (Etli) | Hazır | 107 | 6,5 | 10 | 5 | 1,8 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kara Lahana Sarması | Hazır | 107 | 5 | 12 | 5 | 3 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Dolması (Kıymalı) | Hazır | 101 | 6,5 | 8 | 5 | 1,2 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuru Patlıcan Dolması | Hazır | 128 | 5 | 15 | 6 | 3 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Taze Patlıcan Dolması (Etli) | Hazır | 115 | 6 | 8 | 7 | 2,2 | 180 | 1 Adet 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bezelye Yemeği (Etli, Havuçlu) | Hazır | 95 | 6,5 | 10 | 4 | 3,5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bezelye Yemeği (Zeytinyağlı) | Hazır | 86 | 3,5 | 11 | 4 | 3,8 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Semizotu Yemeği (Pirinçli) | Hazır | 69 | 2,2 | 8 | 3,5 | 1,6 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pazı Kavurma (Yumurtalı) | Hazır | 84 | 4,5 | 4 | 6 | 2 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karnabahar (Fırın, Zeytinyağlı) | Hazır | 73 | 2,3 | 6 | 5 | 2,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Brüksel Lahanası (Fırın, Zeytinyağlı) | Hazır | 87 | 3,2 | 9 | 5 | 3,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patates Oturtma (Kıymalı) | Hazır | 128 | 5 | 12 | 7 | 1,5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patates Yemeği (Etli, Sulu) | Hazır | 95 | 4,5 | 11 | 4 | 1,4 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patates Püresi (Sütlü, Tereyağlı) | Hazır | 106 | 2 | 15 | 4,5 | 1,3 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fırın Patates (Baharatlı Elma Dilim) | Hazır | 151 | 2,4 | 23 | 6 | 2,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mantar Sote | Hazır | 74 | 3 | 5 | 5 | 1,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fırında Kaşarlı Mantar | Hazır | 114 | 7 | 4 | 8 | 1,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Pilav, Makarna & Mantı (20)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Pirinç Pilavı (Tereyağlı) | Hazır | 162 | 2,6 | 28 | 4,5 | 0,4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Şehriyeli Pirinç Pilavı | Hazır | 162 | 2,7 | 28 | 4,5 | 0,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İç Pilav (Kuş Üzümlü, Fıstıklı) | Hazır | 189 | 4 | 28 | 7 | 1 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuklu Pilav | Hazır | 164 | 8 | 22 | 5 | 0,5 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Nohutlu Pilav | Hazır | 167 | 4,5 | 27 | 5 | 2 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bulgur Pilavı (Tereyağlı) | Hazır | 112 | 3,2 | 19 | 3,5 | 4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bulgur Pilavı (Sebzeli, Domatesli) | Hazır | 108 | 3 | 18 | 3,5 | 4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Firik Pilavı | Hazır | 131 | 4 | 22 | 4 | 4,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makarna (Domates Soslu) | Hazır | 142 | 4,5 | 24 | 3,5 | 1,8 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makarna (Bolonez, Kıymalı) | Hazır | 154 | 7 | 20 | 5,5 | 1,6 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makarna (Alfredo, Kremalı Tavuklu) | Hazır | 187 | 8 | 19 | 9 | 1 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makarna (Pesto Soslu) | Hazır | 195 | 5,5 | 24 | 9 | 1,8 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makarna (Ton Balıklı) | Hazır | 162 | 9 | 21 | 5 | 1,5 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Erişte (Tereyağlı) | Hazır | 162 | 5 | 25 | 5 | 1,4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Erişte (Cevizli) | Hazır | 189 | 6 | 24 | 8 | 1,6 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuskus Pilavı | Hazır | 131 | 3,8 | 23 | 3 | 1,4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Şehriye Pilavı (Arpa Şehriye) | Hazır | 158 | 4 | 27 | 4 | 1 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kayseri Mantısı (Yoğurtlu, Soslu) | Hazır | 169 | 7 | 20 | 7 | 1 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sinop Mantısı (Cevizli) | Hazır | 202 | 7 | 24 | 9 | 1,3 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Hingel (Çerkez Mantısı) | Hazır | 186 | 7 | 22 | 8 | 1,2 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Börek, Pide & Hamur İşleri (23)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Su Böreği (Peynirli) | Hazır | 238 | 9 | 24 | 12 | 0,8 | 150 | 1 Dilim 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kol Böreği (Peynirli) | Hazır | 289 | 9 | 30 | 15 | 1 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kol Böreği (Kıymalı) | Hazır | 281 | 9 | 28 | 15 | 1 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kol Böreği (Patatesli) | Hazır | 270 | 6 | 33 | 13 | 1,5 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sigara Böreği (Kızartma) | Hazır | 309 | 9 | 26 | 19 | 0,8 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sigara Böreği (Fırın) | Hazır | 248 | 10 | 30 | 10 | 1 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tepsi Böreği (Ispanaklı) | Hazır | 220 | 7 | 24 | 11 | 1,6 | 150 | 1 Dilim 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tepsi Böreği (Kıymalı) | Hazır | 251 | 10 | 24 | 13 | 1 | 150 | 1 Dilim 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Paçanga Böreği | Hazır | 310 | 11 | 22 | 20 | 0,8 | 90 | 1 Adet 90 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gül Böreği | Hazır | 285 | 8 | 30 | 15 | 1 | 100 | 1 Adet 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gözleme (Peynirli) | Hazır | 239 | 10 | 30 | 9 | 1,2 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gözleme (Patatesli) | Hazır | 221 | 5,5 | 35 | 7 | 2 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gözleme (Kıymalı) | Hazır | 232 | 9,5 | 29 | 9 | 1,3 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gözleme (Ispanaklı) | Hazır | 201 | 6,5 | 29 | 7 | 2 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Katmer (Sade) | Hazır | 320 | 7 | 40 | 15 | 1,5 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Katmer (Kaymaklı) | Hazır | 358 | 7 | 38 | 20 | 1,2 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pide (Kıymalı) | Hazır | 233 | 11 | 30 | 8 | 1,4 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pide (Kuşbaşılı) | Hazır | 246 | 13 | 29 | 9 | 1,3 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pide (Kaşarlı) | Hazır | 265 | 12 | 30 | 11 | 1,2 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pide (Karışık) | Hazır | 260 | 12 | 29 | 11 | 1,3 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pide (Kıymalı Yumurtalı) | Hazır | 238 | 12 | 28 | 9 | 1,3 | 320 | 1 Adet 320 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cantık (Kıymalı) | Hazır | 251 | 11 | 30 | 10 | 1,4 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Haçapuri (Peynirli Pide) | Hazır | 297 | 13 | 28 | 15 | 1 | 250 | 1 Adet 250 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Kahvaltılık & Yumurta Yemekleri (43)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Sahanda Yumurta (Tereyağlı) | Hazır | 205 | 12 | 1 | 17 | 0 | 120 | 1 Porsiyon 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sahanda Yumurta (Zeytinyağlı) | Hazır | 196 | 12 | 1 | 16 | 0 | 120 | 1 Porsiyon 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Omlet (Sade, 2 Yumurtalı) | Hazır | 167 | 11 | 1,5 | 13 | 0 | 130 | 1 Porsiyon 130 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Omlet (Beyaz Peynirli) | Hazır | 193 | 13 | 1,5 | 15 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Omlet (Kaşarlı) | Hazır | 210 | 15 | 1,5 | 16 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Omlet (Sebzeli) | Hazır | 138 | 9 | 3,5 | 10 | 0,8 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Omlet (Mantarlı) | Hazır | 137 | 9,5 | 2,5 | 10 | 0,6 | 170 | 1 Porsiyon 170 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yumurta Beyazı Omleti (3-4 Ak) | Hazır | 73 | 10,5 | 1 | 3 | 0 | 130 | 1 Porsiyon 130 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Menemen (Sade) | Hazır | 108 | 5,5 | 4 | 8 | 1 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Menemen (Kaşarlı) | Hazır | 136 | 8 | 4 | 10 | 1 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Menemen (Sucuklu) | Hazır | 167 | 9 | 4 | 13 | 0,9 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sucuklu Yumurta | Hazır | 264 | 15 | 1,5 | 22 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pastırmalı Yumurta | Hazır | 189 | 17 | 1 | 13 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kavurmalı Yumurta | Hazır | 248 | 16 | 1 | 20 | 0 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çılbır | Hazır | 136 | 8 | 3,5 | 10 | 0 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuymak (Mıhlama) | Hazır | 289 | 9 | 14 | 22 | 0,4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaf Lapası (Sütle Pişmiş) | Hazır | 86 | 4,5 | 12 | 2,5 | 1,5 | 250 | 1 Kase 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaf Lapası (Suyla Pişmiş) | Hazır | 68 | 2,5 | 12 | 1,5 | 1,7 | 250 | 1 Kase 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pankek (Sade, Ev Yapımı) | Hazır | 225 | 6,5 | 30 | 9 | 1 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaflı Muzlu Fit Pankek | Hazır | 170 | 7,5 | 25 | 5 | 2,5 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Krep (Sade) | Hazır | 198 | 6 | 26 | 8 | 0,8 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Akıtma (Cızlama) | Hazır | 224 | 6 | 28 | 10 | 0,8 | 80 | 1 Adet 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kaşarlı Tost (Beyaz Ekmek) | Hazır | 286 | 13 | 30 | 13 | 1,5 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kaşarlı Tost (Tam Buğday Ekmeği) | Hazır | 264 | 14 | 27 | 12 | 4 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karışık Tost (Sucuk ve Kaşar) | Hazır | 301 | 13 | 27 | 16 | 1,3 | 170 | 1 Adet 170 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Beyaz Peynirli Domatesli Tost | Hazır | 243 | 11 | 28 | 10 | 1,6 | 170 | 1 Adet 170 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ayvalık Tostu | Hazır | 258 | 11 | 25 | 13 | 1,6 | 300 | 1 Adet 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavuklu Sandviç | Hazır | 211 | 13 | 25 | 7 | 1,8 | 200 | 1 Adet 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ton Balıklı Sandviç | Hazır | 221 | 12 | 24 | 9 | 1,8 | 200 | 1 Adet 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Peynirli Sandviç | Hazır | 243 | 11 | 28 | 10 | 1,7 | 180 | 1 Adet 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kaşarlı Simit | Hazır | 341 | 13 | 42 | 14 | 2,5 | 150 | 1 Adet 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Üçgen Peynirli Simit | Hazır | 336 | 11 | 45 | 13 | 2,5 | 130 | 1 Adet 130 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Boyoz | Hazır | 387 | 6 | 35 | 25 | 1 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pişi | Hazır | 318 | 6,5 | 40 | 15 | 1,3 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Poğaça (Sade) | Hazır | 360 | 7,5 | 45 | 17 | 1,5 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patatesli Poğaça | Hazır | 325 | 6,5 | 42 | 15 | 1,8 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Zeytinli Poğaça | Hazır | 354 | 7 | 42 | 18 | 1,8 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dereotlu Poğaça | Hazır | 350 | 8 | 42 | 17 | 1,5 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karaköy Poğaçası | Hazır | 398 | 8 | 38 | 24 | 1,2 | 80 | 1 Adet 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çatal (Mahlepli) | Hazır | 437 | 7 | 58 | 20 | 1,5 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tahinli Çörek | Hazır | 402 | 9 | 50 | 19 | 2,5 | 100 | 1 Adet 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ay Çöreği | Hazır | 394 | 7 | 52 | 18 | 2 | 110 | 1 Adet 110 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kete (Kars, Erzurum) | Hazır | 415 | 7 | 48 | 22 | 1,4 | 100 | 1 Adet 100 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Salata & Mezeler (39)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Çoban Salata (Yağsız) | Hazır | 21 | 0,9 | 4,5 | 0,2 | 1,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çoban Salata (Zeytinyağlı) | Hazır | 60 | 0,9 | 4,5 | 4,5 | 1,3 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mevsim Salata (Zeytinyağlı) | Hazır | 54 | 1,2 | 4 | 4 | 1,6 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Akdeniz Salata (Beyaz Peynirli) | Hazır | 101 | 3,5 | 4,5 | 8 | 1,4 | 250 | 1 Porsiyon 250 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ton Balıklı Salata | Hazır | 103 | 9 | 4 | 6 | 1,4 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Izgara Tavuklu Sezar Salata | Hazır | 142 | 10 | 6 | 9 | 1,3 | 300 | 1 Porsiyon 300 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Gavurdağı Salatası | Hazır | 115 | 2,5 | 7 | 9 | 2 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Semizotu Salatası (Yoğurtlu) | Hazır | 53 | 3 | 4 | 3 | 0,8 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Roka Parmesan Salatası | Hazır | 115 | 5 | 4 | 9 | 1,2 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kinoa Salatası (Sebzeli) | Hazır | 110 | 3,5 | 14 | 5 | 2,5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yeşil Mercimek Salatası | Hazır | 108 | 6 | 14 | 4 | 4 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Nohut Salatası | Hazır | 120 | 6 | 15 | 5 | 4,5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Piyaz (Yumurtalı) | Hazır | 112 | 6 | 13 | 5 | 4,5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Piyaz (Tahinli) | Hazır | 145 | 6,5 | 14 | 8 | 4,5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kısır | Hazır | 139 | 3,5 | 22 | 5 | 4 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mercimek Köftesi | Hazır | 158 | 6 | 25 | 4,5 | 3,5 | 30 | 1 Adet 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patates Salatası (Zeytinyağlı) | Hazır | 109 | 1,8 | 15 | 5 | 1,8 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patates Salatası (Mayonezli) | Hazır | 165 | 2 | 13 | 12 | 1,5 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Rus Salatası | Hazır | 173 | 2,5 | 8 | 15 | 1,8 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makarna Salatası (Yoğurtlu) | Hazır | 124 | 4,5 | 18 | 4 | 1 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Patlıcan Salatası (Zeytinyağlı) | Hazır | 90 | 1,2 | 7 | 7 | 2,8 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cacık | Hazır | 52 | 2,8 | 4 | 2,8 | 0,3 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kuru Cacık | Hazır | 91 | 4,5 | 5 | 6 | 0,3 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Haydari | Hazır | 146 | 5 | 4,5 | 12 | 0,2 | 30 | 1 Kaşık 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yoğurtlu Havuç Tarator | Hazır | 102 | 3,5 | 7 | 7 | 1,5 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Borani (Yoğurtlu) | Hazır | 75 | 3 | 5 | 5 | 0,8 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Babagannuş (Yoğurtlu Köz Patlıcan) | Hazır | 83 | 2,5 | 6 | 6 | 2,5 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Şakşuka (Patlıcan ve Biber) | Hazır | 123 | 1,5 | 8 | 10 | 2,5 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Acılı Ezme | Hazır | 75 | 1,5 | 7 | 5 | 1,8 | 80 | 1 Porsiyon 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Muhammara | Hazır | 245 | 4,5 | 18 | 18 | 3,5 | 60 | 1 Porsiyon 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fava (Bakla Ezmesi) | Hazır | 124 | 7 | 15 | 5 | 4,5 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Çerkez Tavuğu | Hazır | 217 | 15 | 6 | 15 | 1,2 | 120 | 1 Porsiyon 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Deniz Börülcesi (Zeytinyağlı) | Hazır | 77 | 1,5 | 5 | 6 | 1,5 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Közlenmiş Kırmızı Biber (Zeytinyağlı) | Hazır | 79 | 1 | 6 | 6 | 1,5 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tarator (Cevizli) | Hazır | 250 | 4 | 10 | 22 | 2 | 30 | 1 Kaşık 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Atom (Süzme Yoğurt ve Acı Biber) | Hazır | 123 | 7 | 4 | 9 | 0,8 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Salatalık Turşusu | Hazır | 9 | 0,3 | 2,2 | 0,2 | 1,2 | 50 | 1 Adet 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Lahana Turşusu | Hazır | 16 | 0,9 | 4,3 | 0,1 | 2,9 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Karışık Turşu | Hazır | 16 | 0,7 | 3,5 | 0,2 | 1,5 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Tatlı, Pastane & Dondurma (72)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Affogato (Espresso ve Dondurma) | Hazır | 191 | 3,5 | 22 | 10 | 0,4 | 120 | 1 Porsiyon 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sütlaç (Fırın) | Hazır | 121 | 3,5 | 20 | 3 | 0,2 | 180 | 1 Kase 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kazandibi | Hazır | 137 | 3,5 | 24 | 3 | 0,1 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tavukgöğsü (Tatlı) | Hazır | 133 | 4,5 | 22 | 3 | 0,1 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Keşkül | Hazır | 156 | 4 | 22 | 6 | 1 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Muhallebi (Sade) | Hazır | 112 | 3,3 | 18 | 3 | 0,1 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sakızlı Muhallebi | Hazır | 116 | 3,3 | 19 | 3 | 0,1 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Supangle | Hazır | 153 | 3,5 | 24 | 5 | 1,2 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Profiterol | Hazır | 273 | 5 | 30 | 15 | 0,8 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ekler Pasta | Hazır | 273 | 5 | 32 | 14 | 0,7 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Trileçe (Karamelli) | Hazır | 229 | 5 | 32 | 9 | 0,2 | 150 | 1 Dilim 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Trileçe (Frambuazlı) | Hazır | 211 | 5 | 30 | 8 | 0,4 | 150 | 1 Dilim 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Güllaç (Cevizli) | Hazır | 160 | 4 | 25 | 5 | 0,6 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Aşure | Hazır | 154 | 3 | 30 | 3 | 2,5 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Tatlısı (Cevizli) | Hazır | 176 | 1,5 | 32 | 5 | 1,6 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kabak Tatlısı (Tahinli) | Hazır | 198 | 2,5 | 32 | 7 | 1,6 | 150 | 1 Porsiyon 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Ayva Tatlısı (Kaymaklı) | Hazır | 194 | 1 | 35 | 6 | 2 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İncir Uyutması | Hazır | 118 | 4,5 | 18 | 3,5 | 1,6 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kemalpaşa Tatlısı | Hazır | 324 | 6 | 55 | 9 | 0,4 | 40 | 1 Adet 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Şekerpare | Hazır | 351 | 4 | 55 | 13 | 0,8 | 40 | 1 Adet 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Revani | Hazır | 279 | 4 | 48 | 8 | 0,6 | 80 | 1 Dilim 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tulumba Tatlısı | Hazır | 338 | 3 | 48 | 15 | 0,6 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Lokma Tatlısı | Hazır | 328 | 3 | 50 | 13 | 0,6 | 12 | 1 Adet 12 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Künefe (Peynirli) | Hazır | 339 | 7 | 40 | 17 | 0,8 | 180 | 1 Porsiyon 180 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Katmer (Antep Fıstıklı, Kaymaklı) | Hazır | 408 | 9 | 40 | 24 | 2 | 200 | 1 Porsiyon 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cevizli Baklava | Hazır | 446 | 6 | 48 | 26 | 2 | 40 | 1 Dilim 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Soğuk Baklava | Hazır | 376 | 7 | 38 | 22 | 1,2 | 70 | 1 Dilim 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Havuç Dilimi Baklava | Hazır | 451 | 7 | 46 | 27 | 2 | 70 | 1 Dilim 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tel Kadayıf | Hazır | 370 | 5 | 50 | 17 | 1,4 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Burma Kadayıf | Hazır | 410 | 7 | 47 | 22 | 2 | 60 | 1 Dilim 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Magnolya (Çilekli) | Hazır | 211 | 4 | 22 | 12 | 0,6 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Magnolya (Muzlu) | Hazır | 219 | 4 | 24 | 12 | 0,6 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tiramisu | Hazır | 293 | 5 | 28 | 18 | 0,6 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| San Sebastian Cheesecake | Hazır | 324 | 7 | 20 | 24 | 0,2 | 130 | 1 Dilim 130 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Limonlu Cheesecake | Hazır | 315 | 6 | 28 | 20 | 0,3 | 130 | 1 Dilim 130 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Frambuazlı Cheesecake | Hazır | 314 | 6 | 30 | 19 | 0,6 | 130 | 1 Dilim 130 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Brownie | Hazır | 441 | 5,5 | 52 | 24 | 2,5 | 70 | 1 Dilim 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sufle (Çikolatalı) | Hazır | 404 | 6 | 42 | 24 | 2 | 100 | 1 Adet 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mozaik Pasta | Hazır | 443 | 6 | 52 | 24 | 2,5 | 60 | 1 Dilim 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yaş Pasta (Çikolatalı) | Hazır | 345 | 4,5 | 42 | 18 | 1,5 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yaş Pasta (Meyveli) | Hazır | 284 | 4 | 36 | 14 | 0,8 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kek (Ev Yapımı, Sade) | Hazır | 374 | 6 | 52 | 16 | 1 | 60 | 1 Dilim 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Islak Kek | Hazır | 371 | 5 | 48 | 18 | 1,5 | 80 | 1 Dilim 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Elmalı Turta | Hazır | 287 | 3 | 38 | 14 | 1,6 | 120 | 1 Dilim 120 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Elmalı Kurabiye | Hazır | 399 | 5 | 55 | 18 | 1,6 | 35 | 1 Adet 35 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Un Kurabiyesi | Hazır | 506 | 6 | 58 | 28 | 1,2 | 20 | 1 Adet 20 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kavala Kurabiyesi | Hazır | 501 | 7 | 52 | 30 | 2,5 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yulaflı Fit Kurabiye (Şekersiz) | Hazır | 386 | 9 | 55 | 16 | 7 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tahinli Kurabiye | Hazır | 470 | 8,5 | 52 | 26 | 3 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Acıbadem Kurabiyesi | Hazır | 431 | 9 | 60 | 18 | 3,5 | 15 | 1 Adet 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Makaron | Hazır | 421 | 6 | 62 | 17 | 2 | 12 | 1 Adet 12 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Donut (Çikolatalı) | Hazır | 433 | 5 | 50 | 24 | 1,6 | 70 | 1 Adet 70 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Donut (Glazürlü) | Hazır | 415 | 5 | 50 | 22 | 1,3 | 60 | 1 Adet 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Berliner | Hazır | 354 | 6 | 45 | 17 | 1,4 | 80 | 1 Adet 80 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Churros | Hazır | 379 | 4,5 | 44 | 21 | 1,8 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Maraş Dondurması (Sade) | Hazır | 201 | 4 | 26 | 9 | 0 | 50 | 1 Top 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dondurma (Çikolatalı) | Hazır | 224 | 3,8 | 28 | 11 | 1,2 | 50 | 1 Top 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dondurma (Meyveli) | Hazır | 187 | 3,2 | 28 | 7 | 0,3 | 50 | 1 Top 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Dondurma (Şekersiz, Proteinli) | Hazır | 132 | 8 | 18 | 4 | 4 | 50 | 1 Top 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Sorbe (Meyveli) | Hazır | 121 | 0,5 | 30 | 0,1 | 0,8 | 50 | 1 Top 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| İrmik Helvası | Hazır | 299 | 4 | 42 | 13 | 1 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Un Helvası | Hazır | 376 | 4,5 | 45 | 20 | 1,2 | 100 | 1 Porsiyon 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Lokum (Sade) | Hazır | 362 | 0 | 90 | 0,2 | 0,1 | 12 | 1 Adet 12 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Lokum (Fıstıklı) | Hazır | 375 | 3 | 82 | 4 | 0,6 | 15 | 1 Adet 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cezerye (Cevizli) | Hazır | 358 | 3 | 70 | 8 | 3 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Cezerye (Fıstıklı) | Hazır | 373 | 4 | 68 | 10 | 2,5 | 25 | 1 Adet 25 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pestil (Dut) | Hazır | 326 | 3 | 78 | 1 | 3,5 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Köme (Cevizli Sucuk) | Hazır | 400 | 6 | 55 | 18 | 3 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pişmaniye | Hazır | 444 | 4 | 78 | 13 | 0,5 | 30 | 1 Porsiyon 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tahin Helvası (Sade) | Hazır | 528 | 12 | 50 | 32 | 4 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Tahin Helvası (Kakaolu) | Hazır | 522 | 11 | 52 | 31 | 4,5 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Yaz Helvası | Hazır | 452 | 8 | 48 | 26 | 3 | 30 | 1 Dilim 30 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Sporcu Beslenmesi (22)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Whey Protein İzolatı | Hazır | 369 | 88 | 2 | 1 | 0 | 30 | 1 Ölçek 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kazein Protein Tozu | Hazır | 356 | 80 | 6 | 1,5 | 1 | 30 | 1 Ölçek 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Bezelye Proteini Tozu | Hazır | 386 | 80 | 4 | 6 | 2 | 30 | 1 Ölçek 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pirinç Proteini Tozu | Hazır | 365 | 78 | 8 | 3 | 3 | 30 | 1 Ölçek 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Soya Proteini Tozu | Hazır | 377 | 86 | 2 | 3 | 1 | 30 | 1 Ölçek 30 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Mass Gainer (Karbonhidrat ve Protein Tozu) | Hazır | 384 | 15 | 75 | 3 | 1,5 | 100 | 1 Ölçek 100 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Protein Bar | Hazır | 394 | 33 | 38 | 14 | 8 | 45 | Adet · Küçük 45 g, Adet · Büyük 60 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Proteinli Gofret Bar | Hazır | 432 | 30 | 40 | 18 | 5 | 40 | 1 Adet 40 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Protein Puding | Hazır | 65 | 6,5 | 6,5 | 1,5 | 0,3 | 200 | 1 Kase 200 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Protein Süt (Kakaolu) | Hazır | 54 | 6,6 | 5 | 0,9 | 0,4 | 330 | 1 Kutu 330 ml, 1 Şişe 500 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Protein Yoğurt (Sade) | Hazır | 60 | 10 | 4,5 | 0,2 | 0 | 150 | 1 Kase 150 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pirinç Unu Kreması (Cream of Rice) | Hazır | 351 | 6,5 | 80 | 0,8 | 1 | 50 | 1 Ölçek 50 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Kreatin Monohidrat | Hazır | 0 | 0 | 0 | 0 | 0 | 5 | 1 Ölçek 5 g | TürKomp / USDA / Türkiye ürün ortalaması |
| BCAA / EAA Tozu | Hazır | 360 | 85 | 5 | 0 | 0 | 10 | 1 Ölçek 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| L-Karnitin (Sıvı) | Hazır | 4 | 0 | 1 | 0 | 0 | 15 | 1 Kaşık 15 ml | TürKomp / USDA / Türkiye ürün ortalaması |
| Kolajen Peptit Tozu | Hazır | 360 | 90 | 0 | 0 | 0 | 10 | 1 Ölçek 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pre-Workout Tozu | Hazır | 40 | 0 | 10 | 0 | 0 | 10 | 1 Ölçek 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Elektrolit Tozu | Hazır | 32 | 0 | 8 | 0 | 0 | 7 | 1 Ölçek 7 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Pirinç Patlağı (Proteinli) | Hazır | 360 | 20 | 65 | 3 | 3,5 | 10 | 1 Adet 10 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Fıstık Ezmesi Tozu (PB2, Az Yağlı) | Hazır | 386 | 46 | 31 | 12 | 15 | 12 | 1 Ölçek 12 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Protein Cips | Hazır | 382 | 40 | 35 | 10 | 4 | 35 | 1 Paket 35 g | TürKomp / USDA / Türkiye ürün ortalaması |
| Protein Pankek Karışımı | Hazır | 364 | 40 | 40 | 6 | 5 | 50 | 1 Ölçek 50 g | TürKomp / USDA / Türkiye ürün ortalaması |

## Diğer (6)

| Besin | Durum | kcal | Protein (g) | Karbonhidrat (g) | Yağ (g) | Lif (g) | Varsayılan Porsiyon (g) | Adet / Boyut | Kaynak |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| Humus (Hazır) | Hazır | 166 | 7,9 | 14,3 | 9,6 | 6 | 30 | — | USDA SR Legacy |
| Tofu | Hazır | 76 | 8,1 | 1,9 | 4,8 | 0,3 | 100 | — | USDA SR Legacy |
| Soya Sütü | Hazır | 54 | 3,3 | 6,3 | 1,8 | 0,6 | 200 | 1 Bardak 200 ml | USDA SR Legacy |
| Badem Sütü (Şekersiz) | Hazır | 15 | 0,6 | 0,3 | 1,2 | 0,2 | 200 | 1 Bardak 200 ml | USDA SR Legacy |
| Domates Salçası | Hazır | 82 | 4,3 | 18,9 | 0,5 | 4,1 | 15 | — | USDA SR Legacy |
| Tarhana (Kuru Toz) | Hazır | 332 | 11 | 65 | 4 | 4 | 15 | 1 Kaşık 15 g | TürKomp / USDA / Türkiye ürün ortalaması |
