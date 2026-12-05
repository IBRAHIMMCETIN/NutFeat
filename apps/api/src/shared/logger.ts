/**
 * PII-maskeli yapısal JSON logger (KVKK).
 * Ad, e-posta, telefon, yorum/not metinleri, token'lar, IP ve presigned URL'ler loga asla açık yazılmaz.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export const MASK = "***";

/** Değeri her zaman maskelenen alan adları (küçük harf, `_`/`-` olmadan karşılaştırılır). */
const SENSITIVE_KEYS = new Set([
  "email",
  "phone",
  "fullname",
  "name",
  "firstname",
  "lastname",
  "birthdate",
  "comment",
  "dietitiancomment",
  "clientnote",
  "dietitiannote",
  "note",
  "notes",
  "url",
  "uploadurl",
  "downloadurl",
  "presignedurl",
  "authorization",
  "cookie",
  "token",
  "idtoken",
  "accesstoken",
  "refreshtoken",
  "expopushtoken",
  "password",
  "ip",
  "sourceip",
  "body",
]);

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PRESIGNED_URL_RE = /https?:\/\/\S*X-Amz-(Signature|Credential)=\S*/gi;
const BEARER_RE = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/g;
// Uluslararası (+90 532 ...) veya yerel (0532 ...) telefon; tarih/saat gibi tireli değerlere dokunmaz.
const PHONE_RE = /\+\d[\d ]{9,}\d|\b05\d{2} ?\d{3} ?\d{2} ?\d{2}\b/g;

const normalizeKey = (key: string) => key.toLowerCase().replace(/[_-]/g, "");

export function maskString(value: string): string {
  return value
    .replace(PRESIGNED_URL_RE, "[presigned-url]")
    .replace(BEARER_RE, "Bearer ***")
    .replace(EMAIL_RE, "[email]")
    .replace(PHONE_RE, "[phone]");
}

/** Nesneyi derin kopyalayarak hassas alanları maskeler. Döngüsel referanslara dayanıklıdır. */
export function maskPii(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (depth > 8) return "[depth]";
  if (typeof value === "string") return maskString(value);
  if (value === null || typeof value !== "object") return value;
  if (seen.has(value)) return "[circular]";
  seen.add(value);

  if (value instanceof Error) {
    return {
      name: value.name,
      message: maskString(value.message),
      ...(value.stack ? { stack: maskString(value.stack) } : {}),
    };
  }
  if (Array.isArray(value)) return value.map((v) => maskPii(v, depth + 1, seen));

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] =
      SENSITIVE_KEYS.has(normalizeKey(k)) && v !== null && v !== undefined
        ? MASK
        : maskPii(v, depth + 1, seen);
  }
  return out;
}

export type LogSink = (line: string) => void;

export interface Logger {
  debug(msg: string, data?: Record<string, unknown>): void;
  info(msg: string, data?: Record<string, unknown>): void;
  warn(msg: string, data?: Record<string, unknown>): void;
  error(msg: string, data?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
}

export function createLogger(
  options: { level?: LogLevel; bindings?: Record<string, unknown>; sink?: LogSink } = {},
): Logger {
  const level = options.level ?? "info";
  const bindings = options.bindings ?? {};
  const sink: LogSink = options.sink ?? ((line) => console.log(line));

  const write = (lvl: LogLevel, msg: string, data?: Record<string, unknown>) => {
    if (LEVEL_ORDER[lvl] < LEVEL_ORDER[level]) return;
    const entry = maskPii({ level: lvl, time: new Date().toISOString(), msg, ...bindings, ...data });
    sink(JSON.stringify(entry));
  };

  return {
    debug: (msg, data) => write("debug", msg, data),
    info: (msg, data) => write("info", msg, data),
    warn: (msg, data) => write("warn", msg, data),
    error: (msg, data) => write("error", msg, data),
    child: (extra) => createLogger({ level, sink, bindings: { ...bindings, ...extra } }),
  };
}
