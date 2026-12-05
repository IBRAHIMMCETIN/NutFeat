import { keys } from "@nutfeat/shared";
import type { ClientDirectory } from "../auth/guards.js";
import type { Db } from "./dynamo.js";

/** `TENANT#<tenantId> / CLIENT#<clientId>` kaydının varlığıyla danışan-kiracı aidiyetini doğrular. */
export function createClientDirectory(db: Db): ClientDirectory {
  return {
    clientBelongsToTenant: (tenantId, clientId) => db.exists(keys.clientProfile(tenantId, clientId)),
  };
}
