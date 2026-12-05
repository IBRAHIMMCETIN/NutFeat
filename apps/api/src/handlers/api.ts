import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { createApp, type App } from "../app.js";
import { createCognitoIdentityProvider } from "../shared/auth/identity.js";
import { createCognitoVerifier } from "../shared/auth/jwt.js";
import { loadConfig } from "../shared/config.js";
import { Db, createDocumentClient } from "../shared/db/dynamo.js";
import { fromApiGatewayEvent, toApiGatewayResult } from "../shared/http/lambda-adapter.js";
import type { AppDeps } from "../shared/http/types.js";
import { createLogger } from "../shared/logger.js";
import { createExpoPushSender } from "../shared/push/expo.js";
import { MediaStorage, createS3Client } from "../shared/s3/media.js";

/** Soğuk başlangıçta bir kez kurulan bağımlılıklar (SDK istemcileri, JWKS önbelleği). */
export function createDefaultDeps(env: NodeJS.ProcessEnv = process.env): AppDeps {
  const config = loadConfig(env);
  return {
    config,
    logger: createLogger({
      level: config.logLevel,
      bindings: { service: "nutfeat-api", stage: config.stage },
    }),
    verifier: createCognitoVerifier(config),
    db: new Db(createDocumentClient(config), config.tableName),
    media: new MediaStorage(createS3Client(config), config.mediaBucket),
    identity: createCognitoIdentityProvider(config),
    push: createExpoPushSender(),
  };
}

let app: App | undefined;

/** API Gateway HTTP API (payload v2) giriş noktası. */
export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> {
  app ??= createApp(createDefaultDeps());
  const res = await app.handle(fromApiGatewayEvent(event));
  return toApiGatewayResult(res);
}
