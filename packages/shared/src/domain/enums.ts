import { z } from "zod";

export const USER_ROLES = ["PLATFORM_ADMIN", "DIETITIAN", "CLIENT"] as const;
export const UserRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof UserRoleSchema>;

/** Öğün şablonları, gün içindeki sırasıyla. */
export const MEAL_TYPES = ["BREAKFAST", "SNACK_1", "LUNCH", "SNACK_2", "DINNER", "SNACK_3"] as const;
export const MealTypeSchema = z.enum(MEAL_TYPES);
export type MealType = z.infer<typeof MealTypeSchema>;

export const MEAL_TYPE_LABELS_TR: Record<MealType, string> = {
  BREAKFAST: "Kahvaltı",
  SNACK_1: "Kuşluk",
  LUNCH: "Öğle",
  SNACK_2: "İkindi",
  DINNER: "Akşam",
  SNACK_3: "Gece",
};

/**
 * PENDING_REVIEW → diyetisyen bekliyor; REVIEWED → onaylandı (yorumlu/yorumsuz);
 * NEEDS_REVISION → "Plana Uygun Değil" dikkat notu (öğün tüketildiği için günlük makrolar etkilenmez).
 */
export const REVIEW_STATUSES = ["PENDING_REVIEW", "REVIEWED", "NEEDS_REVISION"] as const;
export const ReviewStatusSchema = z.enum(REVIEW_STATUSES);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const DIET_PLAN_STATUSES = ["ACTIVE", "ARCHIVED"] as const;
export const DietPlanStatusSchema = z.enum(DIET_PLAN_STATUSES);
export type DietPlanStatus = z.infer<typeof DietPlanStatusSchema>;

export const SUPPLEMENT_FREQUENCIES = ["DAILY", "ALTERNATE_DAYS", "WEEKLY"] as const;
export const SupplementFrequencySchema = z.enum(SUPPLEMENT_FREQUENCIES);
export type SupplementFrequency = z.infer<typeof SupplementFrequencySchema>;

export const SUPPLEMENT_STATUSES = ["ACTIVE", "COMPLETED", "PAUSED"] as const;
export const SupplementStatusSchema = z.enum(SUPPLEMENT_STATUSES);
export type SupplementStatus = z.infer<typeof SupplementStatusSchema>;

export const PHOTO_ANGLES = ["FRONT", "SIDE", "BACK"] as const;
export const PhotoAngleSchema = z.enum(PHOTO_ANGLES);
export type PhotoAngle = z.infer<typeof PhotoAngleSchema>;

export const ACCOUNT_STATUSES = ["ACTIVE", "INVITED", "DISABLED"] as const;
export const AccountStatusSchema = z.enum(ACCOUNT_STATUSES);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const GENDERS = ["FEMALE", "MALE", "OTHER"] as const;
export const GenderSchema = z.enum(GENDERS);
export type Gender = z.infer<typeof GenderSchema>;

export const UPLOAD_KINDS = ["MEAL_PHOTO", "PROGRESS_PHOTO", "LAB_RESULT", "AVATAR"] as const;
export const UploadKindSchema = z.enum(UPLOAD_KINDS);
export type UploadKind = z.infer<typeof UploadKindSchema>;

/** Uygulama içi bildirim türleri (danışan bildirim merkezi). */
export const NOTIFICATION_TYPES = [
  "MEAL_REVIEWED",
  "LAB_REVIEWED",
  "PLAN_PUBLISHED",
  "MEASUREMENT_ADDED",
  "SYSTEM",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const PUSH_PLATFORMS = ["ios", "android"] as const;
export const PushPlatformSchema = z.enum(PUSH_PLATFORMS);
export type PushPlatform = z.infer<typeof PushPlatformSchema>;
