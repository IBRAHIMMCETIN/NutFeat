/**
 * Global besin kataloğunu DynamoDB'ye yükler (idempotent: aynı foodId tekrar yazılırsa üzerine yazar).
 *
 * Kullanım (AWS profile: nutfeat):
 *   pnpm --filter @nutfeat/api seed:foods -- --dry-run
 *   AWS_PROFILE=nutfeat TABLE_NAME=nutfeat-dev pnpm --filter @nutfeat/api seed:foods
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { FoodSeedEntrySchema } from "@nutfeat/shared";
import { z } from "zod";
import seed from "../../seed/foods.tr.json" with { type: "json" };
import { foodFromSeed, scopeKeyOf, toFoodItem } from "../modules/foods/foods.repository.js";

const BATCH_SIZE = 25;
const MAX_RETRIES = 5;

export function buildSeedItems(now: string) {
  const entries = z.array(FoodSeedEntrySchema).parse(seed);
  const ids = new Set<string>();
  for (const e of entries) {
    if (ids.has(e.foodId)) throw new Error(`Yinelenen foodId: ${e.foodId}`);
    ids.add(e.foodId);
  }
  return entries.map((e) => toFoodItem(foodFromSeed(e), scopeKeyOf(undefined), now));
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const items = buildSeedItems(new Date().toISOString());
  console.log(`${items.length} besin doğrulandı.`);
  if (dryRun) {
    console.log("--dry-run: DynamoDB'ye yazılmadı.");
    return;
  }

  const tableName = process.env.TABLE_NAME;
  if (!tableName) throw new Error("TABLE_NAME ortam değişkeni gerekli");
  const region = process.env.AWS_REGION ?? "eu-north-1";
  if (region !== "eu-north-1") throw new Error("NutFeat yalnızca eu-north-1 bölgesinde çalışır");

  const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    let requests = items.slice(i, i + BATCH_SIZE).map((Item) => ({ PutRequest: { Item } }));
    for (let attempt = 0; requests.length > 0; attempt++) {
      if (attempt > MAX_RETRIES) throw new Error("İşlenemeyen öğeler yeniden denemelere rağmen kaldı");
      if (attempt > 0) await new Promise((r) => setTimeout(r, 2 ** attempt * 100));
      const res = await doc.send(new BatchWriteCommand({ RequestItems: { [tableName]: requests } }));
      requests = (res.UnprocessedItems?.[tableName] ?? []) as typeof requests;
    }
    console.log(`${Math.min(i + BATCH_SIZE, items.length)}/${items.length} yazıldı`);
  }
  console.log(`Tamamlandı: ${items.length} besin → ${tableName}`);
}

const isEntrypoint = process.argv[1] !== undefined && import.meta.url.endsWith("seed-foods/index.mjs");
if (isEntrypoint) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
