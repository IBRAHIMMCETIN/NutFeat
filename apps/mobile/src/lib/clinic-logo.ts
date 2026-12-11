import { ClinicLogoUploadInputSchema, type ClinicLogoMimeType } from "@nutfeat/shared";

const EXT_MIME: Record<string, ClinicLogoMimeType> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

/** Seçilen dosyanın MIME tipi; seçici bildirmediyse dosya adındaki uzantıdan çıkarılır. */
export function logoMimeOf(mimeType: string | null | undefined, name?: string | null): string | null {
  if (mimeType) return mimeType.toLowerCase();
  const ext = name?.split(".").pop()?.toLowerCase();
  return (ext && EXT_MIME[ext]) || null;
}

/** Yükleme öncesi doğrulama (sunucu ve presigned imza aynı kuralları uygular: PNG/JPG/WebP/SVG, ≤ 2 MB). */
export function validateLogo(
  mimeType: string | null,
  sizeBytes: number,
): { ok: true; mimeType: ClinicLogoMimeType } | { ok: false; error: string } {
  const parsed = ClinicLogoUploadInputSchema.safeParse({ mimeType, sizeBytes });
  if (parsed.success) return { ok: true, mimeType: parsed.data.mimeType };
  const sizeIssue = parsed.error.issues.some((i) => i.path[0] === "sizeBytes");
  return {
    ok: false,
    error: sizeIssue && mimeType ? "Logo en fazla 2 MB olabilir." : "Logo PNG, JPG, WebP veya SVG olmalıdır.",
  };
}

/** Presigned logo URL'i SVG mi? (React Native `Image` SVG çizemez; `SvgUri` kullanılır.) */
export function isSvgLogoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const path = url.split("?")[0] ?? "";
  return path.toLowerCase().endsWith(".svg");
}
