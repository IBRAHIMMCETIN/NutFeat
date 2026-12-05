import { AppError } from "../errors.js";

export type DynamoKey = Record<string, string | number>;

/** LastEvaluatedKey → istemciye verilen opak sayfa imleci (base64url JSON). */
export function encodeCursor(key: Record<string, unknown> | undefined): string | null {
  if (!key || Object.keys(key).length === 0) return null;
  return Buffer.from(JSON.stringify(key), "utf8").toString("base64url");
}

const invalidCursor = () => new AppError(400, "INVALID_CURSOR", "Geçersiz sayfa imleci");

/**
 * İmleci çözer ve sorgulanan bölüm anahtarıyla eşleştiğini doğrular; başka bir kiracının/danışanın
 * bölümüne işaret eden (kurcalanmış) imleçler reddedilir.
 */
export function decodeCursor(cursor: string, expected: { attr: string; value: string }): DynamoKey {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    throw invalidCursor();
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw invalidCursor();
  const entries = Object.entries(parsed);
  if (entries.length === 0 || entries.length > 4) throw invalidCursor();
  for (const [, v] of entries) {
    if (typeof v !== "string" && typeof v !== "number") throw invalidCursor();
  }
  const key = parsed as DynamoKey;
  if (key[expected.attr] !== expected.value) throw invalidCursor();
  return key;
}
