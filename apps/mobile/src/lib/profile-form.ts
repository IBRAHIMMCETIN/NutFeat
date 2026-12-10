/**
 * Danışan profil formu (danışanın "Bilgileri Düzenle" modu ve Klinik Modu "Profil" sekmesi ortak):
 * profil → form metinleri, form → `PATCH /api/clients/:id/profile` gövdesi. Yalnızca değişen alanlar
 * gönderilir; boşaltılan isteğe bağlı alan `null` olarak gider (sunucuda kaldırılır). Saf, Vitest'li.
 */
import {
  DEFAULT_STEPS_TARGET,
  DEFAULT_WATER_TARGET_ML,
  UpdateClientProfileInputSchema,
  type ActivityLevel,
  type ClientProfile,
  type Gender,
  type NutritionGoal,
  type UpdateClientProfileInput,
} from "@nutfeat/shared";
import type { QueryClient } from "@tanstack/react-query";
import { parseDecimalTr } from "./clinic";
import { isoToTr, trToIso } from "./date-input";

export interface ProfileForm {
  fullName: string;
  phone: string;
  birthDate: string;
  gender: Gender | null;
  heightCm: string;
  startWeightKg: string;
  targetWeightKg: string;
  activityLevel: ActivityLevel | null;
  goal: NutritionGoal | null;
  medicalNotes: string;
  dietaryNotes: string;
  dailyWaterMl: string;
  dailySteps: string;
}

type ProfileLike = Pick<
  ClientProfile,
  | "fullName"
  | "phone"
  | "birthDate"
  | "gender"
  | "heightCm"
  | "startWeightKg"
  | "targetWeightKg"
  | "activityLevel"
  | "goal"
  | "medicalNotes"
  | "dietaryNotes"
  | "targets"
>;

const dec = (n: number | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function profileToForm(p: ProfileLike): ProfileForm {
  return {
    fullName: p.fullName ?? "",
    phone: p.phone ?? "",
    birthDate: isoToTr(p.birthDate),
    gender: p.gender ?? null,
    heightCm: dec(p.heightCm),
    startWeightKg: dec(p.startWeightKg),
    targetWeightKg: dec(p.targetWeightKg),
    activityLevel: p.activityLevel ?? null,
    goal: p.goal ?? null,
    medicalNotes: p.medicalNotes ?? "",
    dietaryNotes: p.dietaryNotes ?? "",
    dailyWaterMl: String(p.targets?.waterMl ?? DEFAULT_WATER_TARGET_ML),
    dailySteps: String(p.targets?.steps ?? DEFAULT_STEPS_TARGET),
  };
}

type Result = { input: UpdateClientProfileInput } | { error: string };

function num(text: string, label: string, min: number, max: number): number | null | { error: string } {
  const n = parseDecimalTr(text);
  if (n === undefined) return null;
  if (Number.isNaN(n) || n < min || n > max) return { error: `${label} ${min}–${max} aralığında olmalı.` };
  return n;
}

/**
 * Formu doğrular ve yalnızca değişen alanları içeren gövdeyi üretir. Hiçbir alan değişmediyse
 * `{ error: "Değişiklik yok" }` döner.
 */
export function profileFormToInput(form: ProfileForm, original: ProfileLike): Result {
  const before = profileToForm(original);
  const out: Record<string, unknown> = {};
  const changed = (k: keyof ProfileForm) => form[k] !== before[k];

  const name = form.fullName.trim().replace(/\s+/g, " ");
  if (name.length < 2) return { error: "Ad soyad en az 2 karakter olmalı." };
  if (name !== before.fullName) out.fullName = name;

  if (changed("phone")) {
    const phone = form.phone.trim();
    if (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone)) return { error: "Telefon numarasını kontrol edin." };
    out.phone = phone || null;
  }
  if (changed("birthDate")) {
    if (form.birthDate.trim() === "") out.birthDate = null;
    else {
      const iso = trToIso(form.birthDate);
      if (!iso) return { error: "Doğum tarihini GG.AA.YYYY biçiminde girin." };
      out.birthDate = iso;
    }
  }
  if (form.gender !== before.gender) out.gender = form.gender;
  if (form.activityLevel !== before.activityLevel) out.activityLevel = form.activityLevel;
  if (form.goal !== before.goal) out.goal = form.goal;

  const numeric: [keyof ProfileForm, string, number, number][] = [
    ["heightCm", "Boy (cm)", 80, 250],
    ["startWeightKg", "Başlangıç kilosu", 20, 400],
    ["targetWeightKg", "Hedef kilo", 20, 400],
  ];
  for (const [k, label, min, max] of numeric) {
    if (!changed(k)) continue;
    const r = num(form[k] as string, label, min, max);
    if (r !== null && typeof r === "object") return r;
    out[k] = r;
  }
  for (const [k, label, min, max] of [
    ["dailyWaterMl", "Günlük su hedefi (ml)", 500, 10000],
    ["dailySteps", "Günlük adım hedefi", 1000, 100000],
  ] as const) {
    if (!changed(k)) continue;
    const r = num(form[k], label, min, max);
    if (r === null) return { error: `${label} boş bırakılamaz.` };
    if (typeof r === "object") return r;
    out[k] = Math.round(r);
  }
  if (changed("medicalNotes")) out.medicalNotes = form.medicalNotes.trim() || null;
  if (changed("dietaryNotes")) out.dietaryNotes = form.dietaryNotes.trim() || null;

  if (Object.keys(out).length === 0) return { error: "Kaydedilecek bir değişiklik yok." };
  const parsed = UpdateClientProfileInputSchema.safeParse(out);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin." };
  return { input: parsed.data };
}

/**
 * Profil kaydı sonrası her iki tarafın önbelleği: danışan uygulaması (`me`, bugünün özeti, klinik
 * hedefler) ve Klinik Modu (`clinic-client`, liste, özetler, klinik ihtiyaç). Diğer cihazdaki ekran
 * odaklanınca/yenilenince sunucudan güncel veriyi çeker.
 */
export function invalidateClientProfileQueries(qc: QueryClient, clientId: string): void {
  for (const key of [
    ["me"],
    ["day", clientId],
    ["activePlan", clientId],
    ["clinical", clientId],
    ["clinic-client", clientId],
    ["clinic-clients"],
    ["clinic-summaries", clientId],
    ["clinic-clinical", clientId],
  ]) {
    void qc.invalidateQueries({ queryKey: key });
  }
}
