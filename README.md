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

## Açık nokta kararları

**Hedefi 0 olan metrikler (adherencePct):** Spec'teki yakınlık formülü hedef 0 için tanımsızdır (0'a bölme).
Karar (`packages/shared/src/engine/adherence.ts`):

- Hedefi 0 (veya tanımsız) olan kalori/makro metriği "hedef girilmemiş" sayılır ve makro ortalamasına katılmaz.
- Planlanan öğün sayısı 0 ise öğün tamamlama bileşeni tanımsızdır.
- Yalnızca bir bileşen tanımlıysa ağırlığın tamamı o bileşene geçer; ikisi de tanımsızsa `adherencePct = null`
  olur ve klinik ortalamasına katılmaz.
- `loggedMealsCount` farklı öğün tipi sayısıdır (aynı öğüne iki kayıt oranı şişirmez).
