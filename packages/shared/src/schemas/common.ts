import { z } from "zod";

const ISO_DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Takvimde gerçekten var olan bir `YYYY-MM-DD` tarihi mi? (ör. 2026-02-30 geçersiz) */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** `YYYY-MM-DD` */
export const IsoDateSchema = z
  .string()
  .refine(isValidIsoDate, { message: "Tarih YYYY-MM-DD formatında olmalı" });

/** `YYYY-MM` */
export const YearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, { message: "Ay YYYY-MM formatında olmalı" });

/** `HH:mm` (24 saat) */
export const TimeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "Saat HH:mm formatında olmalı" });

/**
 * DynamoDB anahtarlarında kullanılan kimlikler. `#` ayırıcısını ve S3 anahtarını
 * bozabilecek karakterleri dışarıda tutar.
 */
export const IdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, { message: "Geçersiz kimlik" });

export const IsoDateTimeSchema = z.iso.datetime({ offset: true });

/** Serbest metin notları (yorum, not) için kırpılmış ve sınırlı string. */
export const noteSchema = (max = 1000) => z.string().trim().min(1).max(max);

/** Sayfalı liste yanıtları için ortak sarmalayıcı. */
export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });

export const DEFAULT_TIME_ZONE = "Europe/Istanbul";

/** Verilen anın belirtilen saat dilimindeki takvim günü (`YYYY-MM-DD`). Varsayılan: Türkiye saati. */
export function isoDateInTimeZone(date: Date, timeZone: string = DEFAULT_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
