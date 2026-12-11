import { ClinicLogoMimeTypeSchema, MAX_UPLOAD_BYTES, type ClinicLogoMimeType } from "@nutfeat/shared";

/** Logo seçicisinin `accept` değeri: PNG, JPG, WebP ve SVG (şeffaf arka plan destekli). */
export const CLINIC_LOGO_ACCEPT = ClinicLogoMimeTypeSchema.options.join(",");

/**
 * Seçilen logo dosyasını yüklemeden önce doğrular (sunucu ve presigned imza da aynı kuralları uygular).
 * Geçerliyse MIME tipini, değilse kullanıcıya gösterilecek hata mesajını döner.
 */
export function validateClinicLogoFile(file: {
  type: string;
  size: number;
}): { ok: true; mimeType: ClinicLogoMimeType } | { ok: false; error: string } {
  const mime = ClinicLogoMimeTypeSchema.safeParse(file.type);
  if (!mime.success) return { ok: false, error: "Logo PNG, JPG, WebP veya SVG olmalıdır." };
  if (file.size <= 0) return { ok: false, error: "Dosya boş görünüyor." };
  if (file.size > MAX_UPLOAD_BYTES.CLINIC_LOGO) return { ok: false, error: "Logo en fazla 2 MB olabilir." };
  return { ok: true, mimeType: mime.data };
}
