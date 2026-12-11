import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  MAX_UPLOAD_BYTES,
  PRESIGN_TTL_SECONDS,
  UPLOAD_MIME_TYPES_BY_KIND,
  type PhotoAngle,
  type UploadKind,
} from "@nutfeat/shared";
import type { AppConfig } from "../config.js";
import { badRequest, forbidden } from "../errors.js";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "image/svg+xml": "svg",
};

export function extensionForMime(mimeType: string): string {
  const ext = EXT_BY_MIME[mimeType];
  if (!ext) throw badRequest("Desteklenmeyen dosya tipi");
  return ext;
}

const clientPrefix = (tenantId: string, clientId: string) => `tenants/${tenantId}/clients/${clientId}/`;
const progressPhotoPrefix = (tenantId: string, clientId: string) =>
  `progress-photos/${tenantId}/${clientId}/`;

/** S3 anahtar düzeni (bkz. spec §4.4). */
export const mediaKeys = {
  clientPrefix,
  mealOriginal: (t: string, c: string, date: string, mealId: string, ext: string) =>
    `${clientPrefix(t, c)}meals/${date}/${mealId}/original.${ext}`,
  mealOptimized: (t: string, c: string, date: string, mealId: string) =>
    `${clientPrefix(t, c)}meals/${date}/${mealId}/optimized.webp`,
  /**
   * Gelişim fotoğrafı: `progress-photos/{dietitianId=tenantId}/{clientId}/{date}_{angle}_{uuid}.{ext}`.
   * Ayrı önek sayesinde IAM/bucket politikası (SSE-S3 zorunluluğu) ve toplu silme yalnızca bu alana uygulanır.
   */
  progressPhoto: (t: string, c: string, date: string, angle: PhotoAngle, photoId: string, ext: string) =>
    `${progressPhotoPrefix(t, c)}${date}_${angle}_${photoId}.${ext}`,
  progressPhotoPrefix: (t: string, c: string) => progressPhotoPrefix(t, c),
  labDocument: (t: string, c: string, month: string, labId: string, ext: string) =>
    `${clientPrefix(t, c)}lab-results/${month}/${labId}/document.${ext}`,
  /** Danışan profil fotoğrafı (danışan klasörü altında; KVKK silme talebinde birlikte silinir). */
  clientAvatar: (t: string, c: string, id: string, ext: string) => `${clientPrefix(t, c)}avatar/${id}.${ext}`,
  /** Diyetisyen (kiracı) profil fotoğrafı. */
  dietitianAvatar: (t: string, id: string, ext: string) => `tenants/${t}/profile/avatar/${id}.${ext}`,
  /** Diyetisyen klinik/marka logosu klasörü (PDF antetinde kullanılır). */
  clinicLogoPrefix: (t: string) => `tenants/${t}/profile/logo/`,
  clinicLogo: (t: string, id: string, ext: string) => `tenants/${t}/profile/logo/${id}.${ext}`,
};

/** Profil fotoğrafı anahtarı oturumdaki kullanıcıya mı ait? (başka kullanıcının dosyası bağlanamaz) */
export function assertAvatarKeyOwned(key: string, prefix: string): void {
  if (key.includes("..") || key.includes("//") || !key.startsWith(prefix)) {
    throw forbidden("Dosya bu kullanıcıya ait değil");
  }
}

/**
 * İstemcinin gönderdiği bir S3 anahtarının (imageKey/fileKey) gerçekten bu kiracı/danışana ait
 * olduğunu doğrular. Başka danışanın dosyasına referans verilmesini engeller.
 */
export function assertKeyBelongsToClient(key: string, tenantId: string, clientId: string): void {
  if (key.includes("..") || key.includes("//") || !key.startsWith(clientPrefix(tenantId, clientId))) {
    throw forbidden("Dosya bu danışana ait değil");
  }
}

/** Görüntüleme süreleri: öğün 15 dk, gelişim fotoğrafı 10 dk, tahlil en fazla 5 dk. */
export const DOWNLOAD_TTL_BY_KIND: Record<UploadKind, number> = {
  MEAL_PHOTO: PRESIGN_TTL_SECONDS.mealPhotoGet,
  PROGRESS_PHOTO: PRESIGN_TTL_SECONDS.progressPhotoGet,
  LAB_RESULT: PRESIGN_TTL_SECONDS.labResultGet,
  AVATAR: PRESIGN_TTL_SECONDS.avatarGet,
  CLINIC_LOGO: PRESIGN_TTL_SECONDS.clinicLogoGet,
};

export interface PresignedUpload {
  url: string;
  key: string;
  expiresIn: number;
  /** İstemcinin PUT isteğinde aynen göndermesi gereken başlıklar (imzaya dahil). */
  headers: Record<string, string>;
}

export interface PresignedDownload {
  url: string;
  expiresIn: number;
}

type Presigner = typeof getSignedUrl;

const SSE_HEADER = "x-amz-server-side-encryption";

/**
 * S3 medya sarmalayıcısı. Dosyalar Lambda'dan geçmez: yalnızca kısa ömürlü presigned URL üretilir.
 */
export class MediaStorage {
  constructor(
    private readonly s3: S3Client,
    readonly bucket: string,
    private readonly presigner: Presigner = getSignedUrl,
  ) {}

  /** 60 sn (gelişim fotoğrafında 5 dk) geçerli PUT URL; Content-Type ve Content-Length imzaya dahildir (boyut/MIME atlatılamaz). */
  async presignUpload(input: {
    key: string;
    kind: UploadKind;
    contentType: string;
    contentLength: number;
  }): Promise<PresignedUpload> {
    const allowed: readonly string[] = UPLOAD_MIME_TYPES_BY_KIND[input.kind];
    if (!allowed.includes(input.contentType))
      throw badRequest("Bu yükleme türü için dosya tipi desteklenmiyor");
    if (
      !Number.isInteger(input.contentLength) ||
      input.contentLength <= 0 ||
      input.contentLength > MAX_UPLOAD_BYTES[input.kind]
    ) {
      throw badRequest("Dosya boyutu limiti aşıldı");
    }
    // Gelişim fotoğrafları: 5 dk PUT + SSE-S3 (AES256) başlığı imzaya dahil (bucket politikası da zorunlu kılar).
    const progress = input.kind === "PROGRESS_PHOTO";
    const expiresIn = progress ? PRESIGN_TTL_SECONDS.progressPhotoUpload : PRESIGN_TTL_SECONDS.upload;
    const url = await this.presigner(
      this.s3,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        ContentType: input.contentType,
        ContentLength: input.contentLength,
        ...(progress ? { ServerSideEncryption: "AES256" as const } : {}),
      }),
      {
        expiresIn,
        signableHeaders: new Set(["content-type", "content-length", ...(progress ? [SSE_HEADER] : [])]),
        // SSE başlığı sorgu dizesine taşınmaz; istemci başlık olarak göndermek zorundadır.
        ...(progress ? { unhoistableHeaders: new Set([SSE_HEADER]) } : {}),
      },
    );
    return {
      url,
      key: input.key,
      expiresIn,
      headers: { "Content-Type": input.contentType, ...(progress ? { [SSE_HEADER]: "AES256" } : {}) },
    };
  }

  /** Eski profil fotoğrafı gibi artık bağlı olmayan nesneyi siler. */
  async deleteObject(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  /**
   * Bir önekteki tüm nesneleri kalıcı olarak siler (unutulma hakkı / rıza geri çekme).
   * Sayfalı ListObjectsV2 + 1000'lik DeleteObjects; silinen nesne sayısını döner.
   */
  async deletePrefix(prefix: string): Promise<number> {
    if (!prefix.endsWith("/") || prefix.split("/").filter(Boolean).length < 3) {
      throw new Error("Toplu silme için güvensiz önek");
    }
    let deleted = 0;
    let token: string | undefined;
    do {
      const page = await this.s3.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
          ContinuationToken: token,
          MaxKeys: 1000,
        }),
      );
      const objects = (page.Contents ?? []).flatMap((o) => (o.Key ? [{ Key: o.Key }] : []));
      if (objects.length > 0) {
        const res = await this.s3.send(
          new DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects: objects, Quiet: true } }),
        );
        if (res.Errors && res.Errors.length > 0) throw new Error("Bazı dosyalar silinemedi");
        deleted += objects.length;
      }
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
    return deleted;
  }

  /** Türüne göre en fazla 15 dk (öğün), 10 dk (gelişim fotoğrafı) veya 5 dk (tahlil) geçerli GET URL. */
  async presignDownload(input: {
    key: string;
    kind: UploadKind;
    expiresIn?: number;
  }): Promise<PresignedDownload> {
    const max = DOWNLOAD_TTL_BY_KIND[input.kind];
    const expiresIn = Math.min(input.expiresIn ?? max, max);
    // SVG doğrudan açılırsa betik çalıştırabilir: indirme olarak sunulur (<img>/fetch ile gösterim etkilenmez).
    const svg = input.key.endsWith(".svg");
    const url = await this.presigner(
      this.s3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        ...(svg ? { ResponseContentDisposition: "attachment", ResponseContentType: "image/svg+xml" } : {}),
      }),
      { expiresIn },
    );
    return { url, expiresIn };
  }
}

export function createS3Client(config: AppConfig): S3Client {
  return new S3Client({ region: config.region });
}
