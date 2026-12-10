import {
  ACTIVITY_LEVELS,
  ACTIVITY_LEVEL_LABELS_TR,
  GENDERS,
  GENDER_LABELS_TR,
  NUTRITION_GOALS,
  NUTRITION_GOAL_LABELS_TR,
  ageFromBirthDate,
  bmiCategoryTr,
  bmiOf,
  isoDateInTimeZone,
  type ClientProfile,
} from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { useAuth } from "../lib/auth";
import { parseDecimalTr } from "../lib/clinic";
import { trToIso } from "../lib/date-input";
import { successHaptic } from "../lib/haptics";
import {
  invalidateClientProfileQueries,
  profileFormToInput,
  profileToForm,
  type ProfileForm,
} from "../lib/profile-form";
import {
  Chip,
  ClinicButton,
  ClinicCard,
  ClinicField,
  ErrorNote,
  Muted,
  SectionTitle,
} from "./clinic/ClinicUI";

const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

function Label({ children }: { children: ReactNode }) {
  return (
    <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
      {children}
    </Text>
  );
}

/**
 * Danışan profil düzenleme formu: kişisel bilgiler, antropometrik temel bilgiler (boy, başlangıç/hedef
 * kilo, yaş, cinsiyet), klinik anamnez & alerji notları ve günlük su/adım hedefleri. Danışan kendi
 * profilinde ("Bilgileri Düzenle"), diyetisyen Klinik Modu danışan detayında kullanır; aynı uç ve
 * aynı doğrulama → iki ekran her zaman senkron.
 */
export function ClientProfileForm({
  clientId,
  profile,
  latestWeightKg,
  onDone,
  audience,
}: {
  clientId: string;
  profile: ClientProfile;
  latestWeightKg?: number | null;
  onDone?: () => void;
  audience: "client" | "dietitian";
}) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState<ProfileForm>(() => profileToForm(profile));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => setForm(profileToForm(profile)), [profile]);

  const save = useMutation({
    mutationFn: (input: Parameters<typeof api.updateClientProfile>[1]) =>
      api.updateClientProfile(clientId, input),
    onSuccess: (updated) => {
      successHaptic();
      setSaved(true);
      // Yanıttaki güncel profil anında yazılır; ardından iki tarafın sorguları tazelenir.
      qc.setQueryData(["clinic-client", clientId], updated);
      invalidateClientProfileQueries(qc, clientId);
      onDone?.();
    },
  });

  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };
  const submit = () => {
    const r = profileFormToInput(form, profile);
    if ("error" in r) return setError(r.error);
    setError(null);
    save.mutate(r.input);
  };

  const today = isoDateInTimeZone(new Date());
  const isoBirth = trToIso(form.birthDate);
  const age = isoBirth && isoBirth <= today ? ageFromBirthDate(isoBirth, today) : null;
  const height = parseDecimalTr(form.heightCm);
  const bmi = bmiOf(latestWeightKg ?? parseDecimalTr(form.startWeightKg), height);

  return (
    <View style={{ gap: 16 }}>
      <ClinicCard>
        <SectionTitle>Kişisel Bilgiler</SectionTitle>
        <ClinicField
          label="Ad soyad"
          value={form.fullName}
          onChangeText={(v) => set("fullName", v)}
          maxLength={120}
          autoCapitalize="words"
        />
        <ClinicField
          label="Telefon"
          value={form.phone}
          onChangeText={(v) => set("phone", v)}
          keyboardType="phone-pad"
          placeholder="+90 5xx xxx xx xx"
          maxLength={20}
        />
        <ClinicField
          label={age !== null ? `Doğum tarihi (GG.AA.YYYY) · ${age} yaş` : "Doğum tarihi (GG.AA.YYYY)"}
          value={form.birthDate}
          onChangeText={(v) => set("birthDate", v)}
          keyboardType="numbers-and-punctuation"
          placeholder="GG.AA.YYYY"
          maxLength={10}
        />
        <View style={{ gap: 8 }}>
          <Label>Cinsiyet</Label>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {GENDERS.map((g) => (
              <Chip
                key={g}
                label={GENDER_LABELS_TR[g]}
                active={form.gender === g}
                onPress={() => set("gender", g)}
              />
            ))}
          </View>
        </View>
      </ClinicCard>

      <ClinicCard>
        <SectionTitle>Antropometrik Bilgiler</SectionTitle>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <ClinicField
            label="Boy (cm)"
            value={form.heightCm}
            onChangeText={(v) => set("heightCm", v)}
            keyboardType="decimal-pad"
          />
          <ClinicField
            label="Başlangıç kilo (kg)"
            value={form.startWeightKg}
            onChangeText={(v) => set("startWeightKg", v)}
            keyboardType="decimal-pad"
          />
          <ClinicField
            label="Hedef kilo (kg)"
            value={form.targetWeightKg}
            onChangeText={(v) => set("targetWeightKg", v)}
            keyboardType="decimal-pad"
          />
        </View>
        {bmi !== null && (
          <Muted>
            BKİ {nf1.format(bmi)} · {bmiCategoryTr(bmi)}
            {latestWeightKg ? ` (güncel ${nf1.format(latestWeightKg)} kg ile)` : " (başlangıç kilosu ile)"}
          </Muted>
        )}
        <View style={{ gap: 8 }}>
          <Label>Günlük aktivite düzeyi</Label>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {ACTIVITY_LEVELS.map((a) => (
              <Chip
                key={a}
                label={ACTIVITY_LEVEL_LABELS_TR[a].split(" (")[0] ?? a}
                active={form.activityLevel === a}
                onPress={() => set("activityLevel", a)}
              />
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Label>Beslenme hedefi</Label>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {NUTRITION_GOALS.map((g) => (
              <Chip
                key={g}
                label={NUTRITION_GOAL_LABELS_TR[g]}
                active={form.goal === g}
                onPress={() => set("goal", g)}
              />
            ))}
          </View>
        </View>
      </ClinicCard>

      <ClinicCard>
        <SectionTitle>
          {audience === "dietitian" ? "Klinik Anamnez & Notlar" : "Sağlık Notlarım"}
        </SectionTitle>
        <ClinicField
          label="Kronik hastalık, ilaç, ameliyat geçmişi"
          value={form.medicalNotes}
          onChangeText={(v) => set("medicalNotes", v)}
          multiline
          maxLength={2000}
          placeholder="Örn. Hipotiroidi · Levotiroksin 50 mcg"
        />
        <ClinicField
          label="Alerji / intolerans ve beslenme notu"
          value={form.dietaryNotes}
          onChangeText={(v) => set("dietaryNotes", v)}
          multiline
          maxLength={500}
          placeholder="Örn. Laktoz intoleransı, fıstık alerjisi"
        />
      </ClinicCard>

      <ClinicCard>
        <SectionTitle>Günlük Hedefler</SectionTitle>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <ClinicField
            label="Su (ml)"
            value={form.dailyWaterMl}
            onChangeText={(v) => set("dailyWaterMl", v)}
            keyboardType="number-pad"
          />
          <ClinicField
            label="Adım"
            value={form.dailySteps}
            onChangeText={(v) => set("dailySteps", v)}
            keyboardType="number-pad"
          />
        </View>
        {audience === "dietitian" && (
          <Muted>Kalori ve makro hedefleri "Plan & Hedefler" sekmesinden güncellenir.</Muted>
        )}
      </ClinicCard>

      <ErrorNote error={error ? new Error(error) : save.error} />
      {saved && !save.isPending && (
        <Muted>
          {audience === "dietitian"
            ? "Profil kaydedildi; danışanın uygulamasına yansıdı."
            : "Bilgileriniz kaydedildi; diyetisyeniniz güncel bilgileri görür."}
        </Muted>
      )}
      <View style={{ flexDirection: "row", gap: 10 }}>
        {onDone && (
          <View style={{ flex: 1 }}>
            <ClinicButton title="Vazgeç" variant="secondary" onPress={onDone} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <ClinicButton title="Kaydet" icon="check" loading={save.isPending} onPress={submit} />
        </View>
      </View>
    </View>
  );
}
