import { z } from "zod";

/**
 * Ortam yapılandırması. Değerler yalnızca ortam değişkenlerinden okunur (bkz. `.env.example`).
 * Tek bölge kuralı: NutFeat yalnızca eu-north-1 (Stockholm) bölgesinde çalışır.
 */
const ConfigSchema = z.object({
  stage: z.enum(["dev", "prod", "test"]),
  region: z.literal("eu-north-1", { message: "NutFeat yalnızca eu-north-1 bölgesinde çalışır" }),
  tableName: z.string().min(1),
  mediaBucket: z.string().min(1),
  cognito: z.object({
    userPoolId: z.string().regex(/^eu-north-1_[A-Za-z0-9]+$/),
    appClientId: z.string().min(1),
    tokenUse: z.enum(["id", "access"]),
  }),
  logLevel: z.enum(["debug", "info", "warn", "error"]),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = ConfigSchema.safeParse({
    stage: env.NUTFEAT_STAGE ?? "dev",
    region: env.AWS_REGION ?? "eu-north-1",
    tableName: env.TABLE_NAME,
    mediaBucket: env.MEDIA_BUCKET,
    cognito: {
      userPoolId: env.COGNITO_USER_POOL_ID,
      appClientId: env.COGNITO_APP_CLIENT_ID,
      tokenUse: env.COGNITO_TOKEN_USE ?? "id",
    },
    logLevel: env.LOG_LEVEL ?? "info",
  });
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Geçersiz API yapılandırması: ${fields}`);
  }
  return parsed.data;
}
