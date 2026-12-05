import type { z } from "zod";
import { AppError, badRequest, fromZodError } from "../errors.js";
import type { HttpRequest } from "./types.js";

/** Gövdeyi JSON olarak ayrıştırır ve Zod şemasıyla doğrular. tenantId gibi alanlar şemada yer almaz. */
export function readJsonBody<T extends z.ZodType>(req: HttpRequest, schema: T): z.infer<T> {
  const contentType = req.headers["content-type"] ?? "";
  if (req.rawBody && contentType && !contentType.toLowerCase().includes("application/json")) {
    throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "İçerik tipi application/json olmalı");
  }
  let data: unknown = {};
  if (req.rawBody && req.rawBody.trim() !== "") {
    try {
      data = JSON.parse(req.rawBody);
    } catch {
      throw badRequest("Gövde geçerli bir JSON değil");
    }
  }
  return parseWith(schema, data);
}

/** Path/query parametreleri ve diğer girdiler için Zod doğrulaması (400 VALIDATION_ERROR). */
export function parseWith<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) throw fromZodError(result.error);
  return result.data;
}
