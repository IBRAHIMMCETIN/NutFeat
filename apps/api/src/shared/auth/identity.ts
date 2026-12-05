import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminDisableUserCommand,
  AdminEnableUserCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import type { AppConfig } from "../config.js";
import { AppError } from "../errors.js";

export interface CreateClientUserInput {
  email: string;
  fullName: string;
  tenantId: string;
  clientId: string;
}

/** Kimlik sağlayıcı portu (Cognito). Testlerde bellek içi sahte kullanılır. */
export interface IdentityProvider {
  /** Danışan kullanıcısını CLIENT rolüyle oluşturur ve geçici şifreli davet e-postası gönderir. */
  createClientUser(input: CreateClientUserInput): Promise<{ sub: string; username: string }>;
  /** Telafi (rollback) için kullanıcıyı siler. */
  deleteUser(username: string): Promise<void>;
  /** Super Admin: diyetisyen kullanıcısını DIETITIAN rolü ve kendi kiracısıyla oluşturur (davet e-postası). */
  createDietitianUser(input: CreateDietitianUserInput): Promise<{ sub: string; username: string }>;
  /** Super Admin: hesabı pasife alır / yeniden açar (pasif kullanıcı giriş yapamaz). */
  setUserEnabled(username: string, enabled: boolean): Promise<void>;
}

export interface CreateDietitianUserInput {
  email: string;
  name: string;
  tenantId: string;
}

/** Claim adları tek yerde: JWT'de `custom:role`, `custom:tenantId`, `custom:clientId` olarak gelir. */
export const CLAIM_ATTRIBUTES = {
  role: "custom:role",
  tenantId: "custom:tenantId",
  clientId: "custom:clientId",
} as const;

function emailTaken(err: unknown): never {
  if (err instanceof Error && err.name === "UsernameExistsException") {
    throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "Bu e-posta adresiyle kayıtlı bir kullanıcı var");
  }
  throw err;
}

export function createCognitoIdentityProvider(config: AppConfig): IdentityProvider {
  const client = new CognitoIdentityProviderClient({ region: config.region });
  const userPoolId = config.cognito.userPoolId;

  return {
    async createDietitianUser(input) {
      try {
        const res = await client.send(
          new AdminCreateUserCommand({
            UserPoolId: userPoolId,
            Username: input.email,
            DesiredDeliveryMediums: ["EMAIL"],
            UserAttributes: [
              { Name: "email", Value: input.email },
              { Name: "email_verified", Value: "true" },
              { Name: "name", Value: input.name },
              { Name: CLAIM_ATTRIBUTES.role, Value: "DIETITIAN" },
              { Name: CLAIM_ATTRIBUTES.tenantId, Value: input.tenantId },
              { Name: "custom:dietitianId", Value: input.tenantId },
            ],
          }),
        );
        const sub = res.User?.Attributes?.find((a) => a.Name === "sub")?.Value;
        const username = res.User?.Username;
        if (!sub || !username) throw new Error("Cognito kullanıcı kimliği dönmedi");
        return { sub, username };
      } catch (err) {
        return emailTaken(err);
      }
    },
    async setUserEnabled(username, enabled) {
      await client.send(
        enabled
          ? new AdminEnableUserCommand({ UserPoolId: userPoolId, Username: username })
          : new AdminDisableUserCommand({ UserPoolId: userPoolId, Username: username }),
      );
    },
    async createClientUser(input) {
      try {
        const res = await client.send(
          new AdminCreateUserCommand({
            UserPoolId: userPoolId,
            Username: input.email,
            DesiredDeliveryMediums: ["EMAIL"],
            UserAttributes: [
              { Name: "email", Value: input.email },
              { Name: "email_verified", Value: "true" },
              { Name: "name", Value: input.fullName },
              { Name: CLAIM_ATTRIBUTES.role, Value: "CLIENT" },
              { Name: CLAIM_ATTRIBUTES.tenantId, Value: input.tenantId },
              { Name: CLAIM_ATTRIBUTES.clientId, Value: input.clientId },
            ],
          }),
        );
        const sub = res.User?.Attributes?.find((a) => a.Name === "sub")?.Value;
        const username = res.User?.Username;
        if (!sub || !username) throw new Error("Cognito kullanıcı kimliği dönmedi");
        return { sub, username };
      } catch (err) {
        if (err instanceof Error && err.name === "UsernameExistsException") {
          throw new AppError(
            409,
            "EMAIL_ALREADY_REGISTERED",
            "Bu e-posta adresiyle kayıtlı bir kullanıcı var",
          );
        }
        throw err;
      }
    },
    async deleteUser(username) {
      await client.send(new AdminDeleteUserCommand({ UserPoolId: userPoolId, Username: username }));
    },
  };
}
