import { z } from "zod";
import { IdSchema } from "./common.js";

/**
 * Cognito JWT'den çözülen kimlik bağlamı. Yetki kararları YALNIZCA buradan verilir;
 * istek gövdesindeki tenantId/clientId'ye asla güvenilmez.
 */
export const AuthContextSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("PLATFORM_ADMIN"), sub: z.string().min(1), tenantId: IdSchema.optional() }),
  z.object({ role: z.literal("DIETITIAN"), sub: z.string().min(1), tenantId: IdSchema }),
  z.object({ role: z.literal("CLIENT"), sub: z.string().min(1), tenantId: IdSchema, clientId: IdSchema }),
]);
export type AuthContext = z.infer<typeof AuthContextSchema>;
