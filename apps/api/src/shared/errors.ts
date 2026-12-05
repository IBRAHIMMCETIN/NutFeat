import { ZodError } from "zod";

export interface ErrorDetail {
  path: string;
  message: string;
}

/** Uygulama hatası: HTTP durum kodu + makine tarafından okunabilir `code`. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetail[] | undefined;
  /** 5xx hatalarda istemciye gösterilmeyen iç sebep (log için). */
  override readonly cause: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    options?: { details?: ErrorDetail[]; cause?: unknown },
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = options?.details;
    this.cause = options?.cause;
  }

  get expose(): boolean {
    return this.status < 500;
  }
}

export const badRequest = (message = "Geçersiz istek", details?: ErrorDetail[]) =>
  new AppError(400, "BAD_REQUEST", message, details ? { details } : undefined);
export const unauthorized = (message = "Kimlik doğrulama gerekli") =>
  new AppError(401, "UNAUTHORIZED", message);
export const forbidden = (message = "Bu kaynağa erişim yetkiniz yok") =>
  new AppError(403, "FORBIDDEN", message);
export const notFound = (message = "Kaynak bulunamadı") => new AppError(404, "NOT_FOUND", message);
export const conflict = (message = "Kayıt çakışması") => new AppError(409, "CONFLICT", message);

/** Zod hatasını, değerleri (PII olabilir) içermeyen 400 hatasına çevirir. */
export function fromZodError(error: ZodError): AppError {
  return new AppError(400, "VALIDATION_ERROR", "İstek doğrulanamadı", {
    details: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  });
}

const THROTTLE_ERRORS = new Set([
  "ProvisionedThroughputExceededException",
  "ThrottlingException",
  "RequestLimitExceeded",
  "SlowDown",
]);

function errorName(err: unknown): string | undefined {
  if (typeof err === "object" && err !== null && "name" in err && typeof err.name === "string")
    return err.name;
  return undefined;
}

function hasConditionalCancellation(err: unknown): boolean {
  if (typeof err !== "object" || err === null || !("CancellationReasons" in err)) return false;
  const reasons = (err as { CancellationReasons?: { Code?: string }[] }).CancellationReasons;
  return Array.isArray(reasons) && reasons.some((r) => r?.Code === "ConditionalCheckFailed");
}

/**
 * Merkezi hata eşleme: AppError aynen, Zod → 400, AWS SDK hataları anlamlı HTTP kodlarına,
 * geri kalan her şey 500 (iç detay istemciye sızdırılmaz).
 */
export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) return fromZodError(err);

  const name = errorName(err);
  switch (name) {
    case "ConditionalCheckFailedException":
      return new AppError(409, "CONFLICT", "Kayıt mevcut durumla çakışıyor", { cause: err });
    case "TransactionCanceledException":
      return hasConditionalCancellation(err)
        ? new AppError(409, "CONFLICT", "Kayıt mevcut durumla çakışıyor", { cause: err })
        : new AppError(
            409,
            "TRANSACTION_CONFLICT",
            "İşlem eşzamanlı bir güncellemeyle çakıştı, tekrar deneyin",
            {
              cause: err,
            },
          );
    case "TransactionConflictException":
      return new AppError(
        409,
        "TRANSACTION_CONFLICT",
        "İşlem eşzamanlı bir güncellemeyle çakıştı, tekrar deneyin",
        {
          cause: err,
        },
      );
    case "NoSuchKey":
    case "NotFound":
      return new AppError(404, "NOT_FOUND", "Dosya bulunamadı", { cause: err });
  }
  if (name && THROTTLE_ERRORS.has(name)) {
    return new AppError(503, "SERVICE_BUSY", "Servis şu an yoğun, lütfen tekrar deneyin", { cause: err });
  }
  return new AppError(500, "INTERNAL_ERROR", "Beklenmeyen bir hata oluştu", { cause: err });
}
