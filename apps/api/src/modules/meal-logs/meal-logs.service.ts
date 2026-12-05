import { calculateMealMacros, keys, type MealLog, type UpsertMealLogInput } from "@nutfeat/shared";
import type { Item, TransactItemInput } from "../../shared/db/dynamo.js";
import { AppError, badRequest } from "../../shared/errors.js";
import type { AppDeps } from "../../shared/http/types.js";
import { assertKeyBelongsToClient, mediaKeys } from "../../shared/s3/media.js";
import type { ClientScope } from "../../shared/auth/guards.js";
import { DayRepository } from "../days/day.repository.js";
import { assertFoodsResolved, resolveItemAmount } from "../foods/food-macros.js";
import { FoodsRepository } from "../foods/foods.repository.js";

export function toMealItem(meal: MealLog): Item {
  return {
    PK: keys.clientDay(meal.clientId, meal.date),
    SK: keys.mealSk(meal.mealType, meal.mealId),
    GSI1PK: keys.gsi1.mealReview(meal.tenantId, meal.reviewStatus),
    GSI1SK: `${meal.date}#${meal.createdAt}`,
    entity: "MEAL_LOG",
    ...meal,
  };
}

/** Öğün fotoğrafı için 15 dk geçerli GET URL'i ekler (fotoğraf yoksa null). */
export async function withPhotoUrl(
  deps: AppDeps,
  meal: MealLog,
): Promise<MealLog & { photoUrl: string | null }> {
  const key = meal.thumbKey ?? meal.imageKey;
  if (!key) return { ...meal, photoUrl: null };
  const { url } = await deps.media.presignDownload({ key, kind: "MEAL_PHOTO" });
  return { ...meal, photoUrl: url };
}

/**
 * Öğün kaydı oluşturur veya aynı `mealId` için günceller. Besin değerleri katalogdan sunucuda hesaplanır
 * (çiğ/hazır 100 g standardı), öğün ve günlük SUMMARY aynı transaction'da yazılır.
 * Danışan güncellediğinde öğün yeniden diyetisyen incelemesine düşer.
 */
export async function upsertMealLog(
  deps: AppDeps,
  scope: ClientScope,
  input: UpsertMealLogInput,
  ids: { newId: () => string; now: string },
): Promise<{ meal: MealLog; summary: ReturnType<typeof DayRepository.compute> }> {
  const mealId = input.mealId ?? ids.newId();

  if (input.imageKey) {
    assertKeyBelongsToClient(input.imageKey, scope.tenantId, scope.clientId);
    const expectedPrefix = mediaKeys
      .mealOriginal(scope.tenantId, scope.clientId, input.date, mealId, "")
      .slice(0, -"original.".length);
    if (!input.imageKey.startsWith(expectedPrefix)) {
      throw badRequest("Fotoğraf anahtarı bu öğün kaydıyla eşleşmiyor");
    }
  }

  const foodIds = input.items.map((i) => i.foodId);
  const foods = await new FoodsRepository(deps.db).resolveMany(scope.tenantId, foodIds);
  assertFoodsResolved(foodIds, foods);
  const { items, totals } = calculateMealMacros(
    input.items.map((i) => {
      const food = foods.get(i.foodId)!;
      const resolved = resolveItemAmount(food, i);
      return { foodId: food.foodId, ...resolved, per100g: food.per100g };
    }),
  );

  const dayRepo = new DayRepository(deps.db);
  const [day, targets] = await Promise.all([
    dayRepo.load(scope.clientId, input.date),
    dayRepo.targets(scope.tenantId, scope.clientId),
  ]);
  const existing = day.meals.find((m) => m.mealId === mealId);
  if (existing && existing.tenantId !== scope.tenantId)
    throw new AppError(403, "FORBIDDEN", "Bu kaynağa erişim yetkiniz yok");

  const meal: MealLog = {
    mealId,
    clientId: scope.clientId,
    tenantId: scope.tenantId,
    date: input.date,
    mealType: input.mealType,
    ...(input.imageKey
      ? { imageKey: input.imageKey }
      : existing?.imageKey
        ? { imageKey: existing.imageKey }
        : {}),
    items,
    totals,
    ...(input.clientNote ? { clientNote: input.clientNote } : {}),
    reviewStatus: "PENDING_REVIEW",
    dietitianComment: null,
    reviewedAt: null,
    createdAt: existing?.createdAt ?? ids.now,
    updatedAt: ids.now,
  };

  const ops: TransactItemInput[] = [];
  if (existing && existing.mealType !== meal.mealType) {
    ops.push({
      Delete: {
        Key: { PK: keys.clientDay(scope.clientId, input.date), SK: keys.mealSk(existing.mealType, mealId) },
      },
    });
  }
  ops.push({
    Put: {
      Item: toMealItem(meal),
      ...(existing ? {} : { ConditionExpression: "attribute_not_exists(PK)" }),
    },
  });

  const meals = [...day.meals.filter((m) => m.mealId !== mealId), meal];
  const summary = DayRepository.compute({ ...day, meals }, targets);
  await dayRepo.writeWithSummary({
    tenantId: scope.tenantId,
    clientId: scope.clientId,
    date: input.date,
    detailOps: ops,
    previous: day.summary,
    metrics: summary,
    now: ids.now,
  });
  return { meal, summary };
}
