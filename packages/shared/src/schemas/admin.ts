import { z } from "zod";
import { FoodCategorySchema, Per100gSchema, WeightStateSchema } from "./nutrition.js";
import { FoodMeasureSchema, FoodUnitSchema, PortionSchema } from "./portion.js";

const quota = z.number().int().min(1).max(10000);

/** `POST /api/admin/dietitians` — Cognito DIETITIAN kullanıcısı + kiracı profili. */
export const CreateDietitianInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email(),
  clinicName: z.string().trim().min(1).max(120),
  title: z.string().trim().max(80).optional(),
  clientQuota: quota.optional(),
});
export type CreateDietitianInput = z.infer<typeof CreateDietitianInputSchema>;

/** `PATCH /api/admin/dietitians/:tenantId` — aktif/pasif ve danışan kotası (`null` = sınırsız). */
export const UpdateDietitianInputSchema = z
  .object({
    status: z.enum(["ACTIVE", "DISABLED"]).optional(),
    clientQuota: quota.nullable().optional(),
    clinicName: z.string().trim().min(1).max(120).optional(),
    title: z.string().trim().max(80).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "En az bir alan gönderilmeli" });
export type UpdateDietitianInput = z.infer<typeof UpdateDietitianInputSchema>;

export interface DietitianSummary {
  tenantId: string;
  name: string;
  email: string;
  clinicName: string | null;
  title: string | null;
  status: string;
  clientQuota: number | null;
  clientsCount: number;
  createdAt: string | null;
}

/** `POST /api/admin/foods` — global kataloğa besin ekleme. */
export const AdminCreateFoodInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: FoodCategorySchema,
  weightState: WeightStateSchema.default("RAW"),
  requiresCooking: z.boolean().optional(),
  per100g: Per100gSchema,
  defaultServingG: z.number().positive().max(2000).optional(),
  unit: FoodUnitSchema.optional(),
  measure: FoodMeasureSchema.optional(),
  portions: z.array(PortionSchema).max(6).optional(),
});
export type AdminCreateFoodInput = z.infer<typeof AdminCreateFoodInputSchema>;

/** `PATCH /api/admin/foods/:foodId` — makro/porsiyon düzenleme veya pasife alma. */
export const AdminUpdateFoodInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    category: FoodCategorySchema.optional(),
    per100g: Per100gSchema.optional(),
    defaultServingG: z.number().positive().max(2000).nullable().optional(),
    portions: z.array(PortionSchema).max(6).nullable().optional(),
    active: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "En az bir alan gönderilmeli" });
export type AdminUpdateFoodInput = z.infer<typeof AdminUpdateFoodInputSchema>;

export interface AdminOverview {
  date: string;
  dietitiansCount: number;
  activeDietitiansCount: number;
  activeClientsCount: number;
  mealsToday: number;
  labsToday: number;
  pendingLabs: number;
  catalogFoodsCount: number;
}
