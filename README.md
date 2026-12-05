# NutFeat

*Beslenme, Dönüşüm & Başarı* — diyetisyenler ve danışanları için çok kiracılı, AWS Serverless SaaS platformu.

## Monorepo

| Workspace         | İçerik                                                                                       |
| :---------------- | :------------------------------------------------------------------------------------------- |
| `packages/shared` | Zod şemaları, domain tipleri, DynamoDB anahtarları, makro & uyum motoru, Soft & Luxury tokenları |
| `apps/api`        | Node.js 22 + TypeScript modüler monolit Lambda (router, JWT, izolasyon guard'ları, DynamoDB/S3) |
| `apps/web`        | Diyetisyen web paneli (Faz 1)                                                                  |
| `apps/mobile`     | Danışan mobil uygulaması (Faz 1)                                                               |
| `infra/envs/dev`  | Terraform (eu-north-1)                                                                         |

## Kurulum

Gereksinimler: Node.js 22.12+ ve pnpm 12 (`npm i -g pnpm@12` veya `npx pnpm@12 ...`).

```powershell
pnpm install
pnpm test          # Vitest (tüm workspace'ler)
pnpm typecheck     # tsc --noEmit (tüm workspace'ler)
pnpm lint          # ESLint
pnpm --filter @nutfeat/api build   # esbuild → apps/api/dist/api/index.mjs
```

API yerelde çalıştırılırken ortam değişkenleri `apps/api/.env.example` dosyasındaki adlarla verilir.

## İlerleme

### Faz 0

- [x] **T0.1** — pnpm workspace, ortak `tsconfig.base.json` (strict + NodeNext), ESLint, Prettier, Vitest projects
- [x] **T0.2** — `packages/shared`: tokenlar, domain tipleri, Zod şemaları, `calculateMealMacros`, `calculateDailySummary`, `calculateAdherenceScore`, klinik ortalaması, Tanita Δ + birim testleri
- [ ] **T0.3** — Terraform: API Gateway, Lambda, SQS/DLQ, GSI2, Pre Token Generation (DynamoDB/S3/Cognito mevcut)
- [x] **T0.4** — `apps/api`: router, Cognito JWT middleware, tenant/client guard'ları, `AppError` eşleme, PII-maskeli logger, DynamoDB/S3 sarmalayıcıları, `GET /api/health`, `GET /api/me`

### Faz 1 (backend)

- [x] **T1.1** — `GET /api/me` (profil + KVKK durumu), `POST /api/clients` (Cognito CLIENT kullanıcısı + DynamoDB profili; profil yazılamazsa Cognito kullanıcısı geri alınır), `GET /api/clients` (seçili günün özetiyle), `GET /api/clients/:clientId`, `PATCH /api/clients/:clientId/targets`
- [x] **T1.2** — 229 besinlik çiğ ağırlık standartlı global katalog (`apps/api/seed/foods.tr.json`, [docs/FOOD_CATALOG.md](docs/FOOD_CATALOG.md)), `GET /api/foods` (global + kiracı araması / sayfalı katalog), `POST /api/foods`
- [x] **T1.3** — `POST /api/clients/:clientId/diet-plans` (önceki planı tek TransactWriteItems ile arşivler; aktif plan işaretçisi iyimser kilitli), `GET /api/clients/:clientId/diet-plans/active`
- [x] **T1.4** — `apps/web` Diyetisyen Yönetim Paneli: Cognito girişi (ilk girişte şifre değiştirme), sol sabit menü, KPI kartları (`GET /api/dashboard/overview`), danışan listesi/oluşturma/detay, hedef düzenleme, çiğ/hazır/pişmiş rozetli besin aramalı diyet planı editörü
- [x] **T1.5** — `apps/mobile` Danışan uygulaması (Expo SDK 58 + Expo Router + NativeWind): giriş, KVKK onay ekranı (`POST /api/me/kvkk-consent`), 5 sekmeli alt menü, kalori halkası ve aktif diyet planı (öğün saatleri + hedef kaloriler)

Yerel geliştirme:

```powershell
$env:AWS_PROFILE='nutfeat'; pnpm --filter @nutfeat/api dev   # API → http://localhost:3001 (gerçek dev kaynakları)
pnpm --filter @nutfeat/web dev                                  # Panel → http://localhost:5173 (/api proxy'si)
pnpm --filter @nutfeat/web dev:mock                             # Backend olmadan örnek verilerle panel
pnpm --filter @nutfeat/mobile start                             # Expo (EXPO_PUBLIC_API_BASE_URL = bilgisayarın LAN IP'si:3001)
```

Besin kataloğu komutları:

```powershell
pnpm --filter @nutfeat/api seed:foods -- --dry-run   # doğrular, DynamoDB'ye yazmaz
$env:AWS_PROFILE='nutfeat'; $env:TABLE_NAME='nutfeat-dev'; pnpm --filter @nutfeat/api seed:foods
pnpm --filter @nutfeat/api catalog:foods             # docs/FOOD_CATALOG.md dosyasını yeniden üretir
```

## Açık nokta kararları

**Hedefi 0 olan metrikler (adherencePct):** Spec'teki yakınlık formülü hedef 0 için tanımsızdır (0'a bölme).
Karar (`packages/shared/src/engine/adherence.ts`):

- Hedefi 0 (veya tanımsız) olan kalori/makro metriği "hedef girilmemiş" sayılır ve makro ortalamasına katılmaz.
- Planlanan öğün sayısı 0 ise öğün tamamlama bileşeni tanımsızdır.
- Yalnızca bir bileşen tanımlıysa ağırlığın tamamı o bileşene geçer; ikisi de tanımsızsa `adherencePct = null`
  olur ve klinik ortalamasına katılmaz.
- `loggedMealsCount` farklı öğün tipi sayısıdır (aynı öğüne iki kayıt oranı şişirmez).

Bu kurallar İbo tarafından 2026-12-05 tarihinde onaylandı.

**Çiğ ağırlık standardı:** Pişirilerek tüketilen et, tavuk, balık, yumurta, baklagil, tahıl ve sebzeler çiğ 100 g
değerleriyle tutulur ve `displayLabel` içinde `(Çiğ)` ibaresi taşır (`weightState: RAW`). Hazır tüketilen besinler
adlarıyla gösterilir; pişmiş değerle eklenen kiracı besinleri `(Pişmiş)` etiketi alır (`weightState: COOKED`).
