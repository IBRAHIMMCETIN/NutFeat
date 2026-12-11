import type { AppDeps } from "../../shared/http/types.js";

/** Profil fotoğrafı anahtarı varsa kısa ömürlü (15 dk) görüntüleme URL'i; yoksa `null` (baş harf rozeti). */
export async function avatarUrlOf(deps: AppDeps, key: unknown): Promise<string | null> {
  if (typeof key !== "string" || key === "") return null;
  const { url } = await deps.media.presignDownload({ key, kind: "AVATAR" });
  return url;
}

/** Klinik/marka logosu anahtarı varsa 60 dk geçerli görüntüleme URL'i; yoksa `null` (PDF'te yalnızca ad/unvan). */
export async function clinicLogoUrlOf(deps: AppDeps, key: unknown): Promise<string | null> {
  if (typeof key !== "string" || key === "") return null;
  const { url } = await deps.media.presignDownload({ key, kind: "CLINIC_LOGO" });
  return url;
}
