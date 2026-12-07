import {
  ACTIVITY_LEVELS,
  ACTIVITY_LEVEL_LABELS_TR,
  NUTRITION_GOALS,
  NUTRITION_GOAL_LABELS_TR,
  ageFromBirthDate,
  isoDateInTimeZone,
  type ActivityLevel,
  type ClientProfile,
  type Gender,
  type NutritionGoal,
} from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useAuth } from "../lib/auth";
import { isoToTr, trToIso } from "../lib/date-input";
import { successHaptic, tapHaptic } from "../lib/haptics";
import { useClientId } from "../lib/queries";
import { Body, Card, ErrorText, Field, PrimaryButton } from "./ui";

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      className={`rounded-full border px-4 py-2 ${selected ? "border-accent-gold-dark bg-accent-gold-dark" : "border-hairline bg-offwhite"}`}
    >
      <Text className={`font-sans-medium text-sm ${selected ? "text-white" : "text-text-primary"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

function Label({ children }: { children: string }) {
  return <Text className="font-sans-medium text-xs text-text-secondary">{children}</Text>;
}

/**
 * Danışanın kişisel bilgileri (cinsiyet, doğum tarihi, boy, aktivite düzeyi, beslenme hedefi).
 * Diyetisyen bu bilgiler ve güncel Tanita/kilo ölçümüyle günlük kalori & makro ihtiyacını hesaplar.
 */
export function PersonalInfoCard({ profile }: { profile: ClientProfile | null | undefined }) {
  const { api } = useAuth();
  const clientId = useClientId();
  const qc = useQueryClient();
  const [gender, setGender] = useState<Gender | null>(null);
  const [birth, setBirth] = useState("");
  const [height, setHeight] = useState("");
  const [activity, setActivity] = useState<ActivityLevel | null>(null);
  const [goal, setGoal] = useState<NutritionGoal | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setGender(profile.gender === "OTHER" ? null : (profile.gender ?? null));
    setBirth(isoToTr(profile.birthDate));
    setHeight(profile.heightCm ? String(profile.heightCm).replace(".", ",") : "");
    setActivity(profile.activityLevel ?? null);
    setGoal(profile.goal ?? null);
  }, [profile]);

  const save = useMutation({
    mutationFn: (input: Parameters<typeof api.updateClientProfile>[1]) =>
      api.updateClientProfile(clientId, input),
    onSuccess: () => {
      successHaptic();
      setSaved(true);
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  function submit() {
    setFormError(null);
    setSaved(false);
    const birthDate = birth.trim() === "" ? null : trToIso(birth);
    if (birth.trim() !== "" && !birthDate) return setFormError("Doğum tarihini GG.AA.YYYY biçiminde girin.");
    const heightCm = height.trim() === "" ? null : Number(height.replace(",", "."));
    if (heightCm !== null && (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 250)) {
      return setFormError("Boyu santimetre olarak girin (80–250).");
    }
    save.mutate({ gender, birthDate, heightCm, activityLevel: activity, goal });
  }

  const today = isoDateInTimeZone(new Date());
  const isoBirth = trToIso(birth);
  const age = isoBirth && isoBirth <= today ? ageFromBirthDate(isoBirth, today) : null;

  return (
    <Card className="gap-4">
      <View className="gap-1">
        <Text className="font-serif text-lg text-text-primary">Kişisel Bilgiler & Hedef</Text>
        <Body className="text-xs">
          Diyetisyeniniz bu bilgiler ve Tanita ölçümlerinizle günlük kalori ve makro ihtiyacınızı hesaplar.
        </Body>
      </View>

      <View className="gap-2">
        <Label>Cinsiyet</Label>
        <View className="flex-row gap-2">
          <Chip label="Kadın" selected={gender === "FEMALE"} onPress={() => setGender("FEMALE")} />
          <Chip label="Erkek" selected={gender === "MALE"} onPress={() => setGender("MALE")} />
        </View>
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Field
            label={age !== null ? `Doğum tarihi · ${age} yaş` : "Doğum tarihi"}
            placeholder="GG.AA.YYYY"
            keyboardType="numbers-and-punctuation"
            value={birth}
            onChangeText={setBirth}
            maxLength={10}
          />
        </View>
        <View className="w-28">
          <Field
            label="Boy (cm)"
            placeholder="170"
            keyboardType="decimal-pad"
            value={height}
            onChangeText={setHeight}
          />
        </View>
      </View>

      <View className="gap-2">
        <Label>Günlük aktivite düzeyi</Label>
        <View className="gap-2">
          {ACTIVITY_LEVELS.map((a) => (
            <Pressable
              key={a}
              accessibilityRole="radio"
              accessibilityState={{ selected: activity === a }}
              onPress={() => {
                tapHaptic();
                setActivity(a);
              }}
              className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3 ${activity === a ? "border-accent-gold-dark bg-champagne" : "border-hairline bg-offwhite"}`}
            >
              <View
                className={`h-4 w-4 rounded-full border-2 ${activity === a ? "border-accent-gold-dark bg-accent-gold-dark" : "border-hairline"}`}
              />
              <Text className="flex-1 font-sans text-sm text-text-primary">
                {ACTIVITY_LEVEL_LABELS_TR[a]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="gap-2">
        <Label>Beslenme hedefi</Label>
        <View className="flex-row flex-wrap gap-2">
          {NUTRITION_GOALS.map((g) => (
            <Chip
              key={g}
              label={NUTRITION_GOAL_LABELS_TR[g]}
              selected={goal === g}
              onPress={() => setGoal(g)}
            />
          ))}
        </View>
      </View>

      {formError && <ErrorText error={new Error(formError)} />}
      <ErrorText error={save.error} />
      {saved && !save.isPending && (
        <Body className="text-xs text-status-success">Bilgileriniz kaydedildi.</Body>
      )}
      <PrimaryButton title="Bilgilerimi Kaydet" onPress={submit} loading={save.isPending} />
    </Card>
  );
}
