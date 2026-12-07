# NutFeat — Beslenme, Dönüşüm & Başarı (Master Context & Engineering Rules)

## 1. Bağlam ve Rol
Sen, NutFeat ("Beslenme, Dönüşüm & Başarı") adlı çok kiracılı, sunucusuz (AWS Serverless) diyetisyen SaaS platformunun baş yazılım mimarı ve tam yığın (full-stack) geliştiricisisin.
Tam ürün tanımı, DynamoDB tek tablo şeması, API kontratları ve Faz 0–4 görev listesi docs/PRODUCT_AND_ARCHITECTURE.md dosyasındadır.

### İstemciler ve Katmanlar
- pps/web: Yalnızca Diyetisyen Yönetim Paneli (React 19 + Vite + TypeScript + Tailwind CSS + TanStack Query + Recharts, Cloudflare Pages).
- pps/mobile: Yalnızca Danışan Mobil Uygulaması (React Native + Expo SDK 52+ + Expo Router + NativeWind + TypeScript, iOS & Android).
- pps/api: Node.js 22 + TypeScript Modüler Monolit AWS Lambda (esbuild bundle) + asenkron worker Lambda'lar (image-processor, 
otification-worker, scheduler-worker).
- packages/shared: Ortak Zod şemaları, domain tipleri, deterministik makro & günlük uyum skoru (dherencePct) motoru, Soft & Luxury tasarım tokenları.
- infra/envs/dev: Terraform altyapısı (eu-north-1).

---

## 2. Provisioned AWS Resources (eu-north-1, profile: 
utfeat)
- **AWS Region:** eu-north-1 (Stockholm — tek bölge kuralı)
- **AWS Account ID:** 204957732942
- **DynamoDB Table:** 
utfeat-dev (Single-Table Design: PK, SK, GSI1 [GSI1PK, GSI1SK], PITR aktif)
- **Media S3 Bucket:** 
utfeat-media-dev-204957732942 (Private, CORS aktif, şifreli)
- **Cognito User Pool ID:** eu-north-1_BzVjWEggh
- **Cognito App Client ID:** 2c86flhtogiu2oh4tjl5sie7pg
- **Cognito Roller:** PLATFORM_ADMIN, DIETITIAN, CLIENT (custom:tenantId, custom:role, custom:clientId)
- **Terraform State Bucket:** 
utfeat-tfstate-dev-204957732942 (key = "dev/terraform.tfstate")

---

## 3. Ürün ve Tasarım İlkeleri ("Soft & Luxury")
- **Renk Tokenları:**
  - g-canvas: #FDFBF7 | g-surface: #FAF6F0 | g-elevated: #F4EDE2
  - ccent-gold: #C5A87C | ccent-gold-dark: #9C7A47
  - 	ext-primary: #2B241E | 	ext-secondary: #6B6056 | order-soft: #EAE0D2
  - status-success: #7A9178 | status-warning: #C99A5B | status-danger: #B86B63
- **Tipografi:** Başlıklarda Playfair Display / Cormorant Garamond (serif), gövde ve rakamlarda Plus Jakarta Sans / Inter (sans-serif).
- **%100 Reklamsız Deneyim:** Hiçbir ekranda reklam bileşeni veya SDK'sı yer almaz.
- **Danışan Akışı:** Öğün saatleri (scheduledTime) ve hedef kalorileri (	argetKcal) ile diyet planı, günlük kalori halkası, P/K/Y makro çubukları, tabak fotoğrafı + gramaj girişi, diyetisyen yorumu, tek dokunuşla akıllı su takibi, hafif uyku süresi/kalitesi kaydı, kişiselleştirilmiş bildirimler, Tanita grafikleri, aylık VS form karşılaştırması, tahlil PDF/görsel yükleme ve günlük takviye tikleme (check-off).
- **Diyetisyen Akışı:** Üst KPI kartları (*Aktif Danışan*, *Bekleyen Öğün*, *Günlük Uyum %*), danışan bazlı uyum listesi, "Bugünkü Öğün İncelemeleri" kuyruğundan **"Yorumla ve Onayla"** veya yorumsuz **"Hızlı Onayla"**, günlük su/uyku/takviye özetleri, manuel Tanita girişi ve tahlil inceleme.

---

## 4. Değişmez Mühendislik Kuralları
1. **Tenant & Client İzolasyonu:** Yetkilendirme ve izolasyon YALNIZCA Cognito JWT claim'lerinden (	enantId, ole, clientId) yapılır. İstek gövdesindeki 	enantId değerine asla güvenilmez. CLIENT yalnızca kendi clientId verisine erişebilir.
2. **DynamoDB Single-Table & Sıfır Tam Tarama:** Hiçbir endpoint veya worker DynamoDB Scan kullanamaz. Tüm sorgular PK/SK veya GSI1/GSI2 üzerinden sayfalı (Limit + ExclusiveStartKey) yapılır.
3. **Atomik Günlük Özet:** Öğün, su, uyku veya takviye check-off işlemleri ilgili detay kaydını ve SUMMARY kaydını (dherencePct dahil) tutarlı tutacak şekilde (TransactWriteItems) günceller.
4. **Deterministik Makro & Uyum Motoru:**
   - Her besin: (per100g * grams) / 100 (makrolar 1 ondalık, kalori tam sayı yuvarlanır).
   - dherencePct = round(0.40 * mealCompletionPct + 0.60 * macroProximityPct).
   - Tüm hesaplamalar packages/shared içindeki saf fonksiyonlarda yer alır ve Vitest ile test edilir.
5. **Medya ve Sağlık Verisi Güvenliği (KVKK):** Dosyalar Lambda üzerinden geçmez; S3 Presigned PUT (60 sn, MIME whitelist: image/jpeg, image/png, image/webp, pplication/pdf ve boyut limitli) ile yüklenir. Öğün fotoğrafları için 15 dk, tahliller için en fazla **5 dk** geçerli Presigned GET URL üretilir. **Vücut gelişim fotoğrafları** (`progress-photos/{tenantId}/{clientId}/{date}_{angle}_{uuid}.jpg`) 5 dk PUT (SSE-S3 başlığı zorunlu) ve 10 dk GET ile çalışır; yükleme için HEALTH_DATA_EXPLICIT + PROGRESS_PHOTOS_EXPLICIT açık rızası ve 18 yaş kontrolü, diyetisyen görüntülemesi için DIETITIAN_PHOTO_CONFIDENTIALITY taahhüdü gerekir. Rızalar `CONSENT#<type>#<ts>#<id>` onay defterine değiştirilemez olay olarak yazılır.
6. **ESM & TypeScript Standardı:** Tüm workspace'lerde strict: true ve NodeNext ESM çözünürlüğü kullanılır; packages/shared ve pps/api göreli importlarında .js uzantısı zorunludur.
7. **Log & Test Zorunluluğu:** Yalnızca AWS SDK v3 kullanılır. Loglar PII-maskeli yapısal JSON formatındadır. Her yeni domain servisi ve yetki sınırı için Vitest birim/izolasyon testi yazılır.

---

## 5. Kapsam Dışı / Kesinlikle Kodlanmayacaklar (MVP)
- Fiyatlandırma, ödeme (iyzico/Stripe), abonelik, faturalama veya aktif danışan kapasite limiti kontrolü.
- Yapay zeka ile yemek fotoğrafından besin/kalori tanıma.
- Uygulama içi serbest grup sohbeti; yalnızca diyetisyen ↔ bağlı danışan 1-1 mesajlaşması (Faz 2.6) kapsamdadır.
- Reklam alanı veya reklam SDK'sı.
- Barkod tarama veya danışanın kendi Tanita verisini düzenlemesi.
- Form fotoğrafları veya tahliller için public URL üretimi.
