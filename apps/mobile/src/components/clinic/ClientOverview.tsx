import { Feather } from "@expo/vector-icons";
import {
  ACTIVITY_LEVEL_LABELS_TR,
  ALLERGEN_LABELS_TR,
  DIETARY_PREFERENCE_LABELS_TR,
  GENDER_LABELS_TR,
  type Allergen,
  type DietaryPreference,
} from "@nutfeat/shared";
import type { ClientDetail } from "@nutfeat/shared/client";
import { useQuery } from "@tanstack/react-query";
import { Text, View } from "react-native";
import { useAuth } from "../../lib/auth";
import { dayProgress } from "../../lib/clinic";
import {
  ClinicCard,
  ErrorNote,
  Loading,
  MiniProgress,
  Muted,
  SectionTitle,
  StatusPill,
  clinic,
  cs,
} from "./ClinicUI";

const nf0 = new Intl.NumberFormat("tr-TR");
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));

function Tag({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "danger" }) {
  return (
    <View
      style={{
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: tone === "danger" ? "rgba(184,107,99,0.3)" : clinic.border,
        backgroundColor: tone === "danger" ? "rgba(184,107,99,0.08)" : clinic.bg,
      }}
    >
      <Text
        className="font-sans-medium"
        style={{ fontSize: 12, color: tone === "danger" ? clinic.danger : clinic.text }}
      >
        {label}
      </Text>
    </View>
  );
}

/** Danışan detayı "Özet": bugün, son 7 günün su/adım/uyku geçmişi, beslenme tercihleri & alerjenler, kişisel bilgiler. */
export function ClientOverview({ client }: { client: ClientDetail }) {
  const { api } = useAuth();
  const summaries = useQuery({
    queryKey: ["clinic-summaries", client.clientId],
    queryFn: () => api.daySummaries(client.clientId, 7),
  });
  const rows = summaries.data?.items ?? [];
  const today = rows[rows.length - 1] ?? null;
  const p = dayProgress(today, client.targets);
  const prefs = (client.dietaryPreferences ?? []) as DietaryPreference[];
  const allergens = (client.allergens ?? []) as Allergen[];
  const disliked = client.dislikedFoods ?? [];

  return (
    <View style={{ gap: 16 }}>
      <ClinicCard>
        <SectionTitle
          action={
            today?.adherencePct != null ? (
              <StatusPill label={`Uyum %${today.adherencePct}`} tone="success" />
            ) : undefined
          }
        >
          Bugün
        </SectionTitle>
        {summaries.isLoading ? (
          <Loading />
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: 14 }}>
              <MiniProgress
                icon="droplet"
                label="Su"
                value={`${nf1.format(p.water.current / 1000)} / ${nf1.format(p.water.target / 1000)} L`}
                pct={p.water.pct}
              />
              <MiniProgress
                icon="activity"
                label="Adım"
                value={`${nf0.format(p.steps.current)} / ${nf0.format(p.steps.target)}`}
                pct={p.steps.pct}
              />
              <MiniProgress
                icon="moon"
                label="Uyku"
                value={p.sleep.current ? `${nf1.format(p.sleep.current)} sa` : "—"}
                pct={p.sleep.pct}
              />
            </View>
            {today && (
              <Muted>
                {nf0.format(today.consumedKcal)} / {nf0.format(today.targetKcal)} kcal ·{" "}
                {today.loggedMealsCount}/{today.plannedMealsCount} öğün kaydı
              </Muted>
            )}
          </>
        )}
        <ErrorNote error={summaries.error} />
      </ClinicCard>

      <ClinicCard>
        <SectionTitle
          action={
            summaries.data?.avgSteps != null ? (
              <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
                Ort. {nf0.format(summaries.data.avgSteps)} adım
              </Text>
            ) : undefined
          }
        >
          Son 7 Gün
        </SectionTitle>
        {rows.length === 0 && !summaries.isLoading && <Muted>Son 7 günde günlük kayıt bulunmuyor.</Muted>}
        <View style={{ gap: 8 }}>
          {[...rows].reverse().map((r) => (
            <View
              key={r.date}
              accessibilityLabel={`${dayLabel(r.date)}: su ${r.waterConsumedMl} ml, ${r.steps ?? 0} adım, uyku ${r.sleepDurationHours ?? 0} saat`}
              style={[
                cs.row,
                {
                  borderRadius: 14,
                  backgroundColor: clinic.bg,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  gap: 8,
                },
              ]}
            >
              <Text className="font-sans-medium text-text-primary" style={{ width: 86, fontSize: 12 }}>
                {dayLabel(r.date)}
              </Text>
              <Stat icon="droplet" text={`${nf1.format(r.waterConsumedMl / 1000)} L`} />
              <Stat icon="activity" text={r.steps != null ? nf0.format(r.steps) : "—"} />
              <Stat
                icon="moon"
                text={r.sleepDurationHours != null ? `${nf1.format(r.sleepDurationHours)} sa` : "—"}
              />
            </View>
          ))}
        </View>
      </ClinicCard>

      <ClinicCard>
        <SectionTitle>Beslenme Tercihleri & Alerjenler</SectionTitle>
        <View style={{ gap: 6 }}>
          <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
            Beslenme tarzı
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {prefs.length ? (
              prefs.map((x) => <Tag key={x} label={DIETARY_PREFERENCE_LABELS_TR[x] ?? x} />)
            ) : (
              <Tag label="Standart" />
            )}
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
            Alerjenler
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {allergens.length ? (
              allergens.map((x) => <Tag key={x} tone="danger" label={ALLERGEN_LABELS_TR[x] ?? x} />)
            ) : (
              <Muted>Bildirilmiş alerjen yok.</Muted>
            )}
          </View>
        </View>
        {disliked.length > 0 && (
          <View style={{ gap: 6 }}>
            <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
              Tüketmek istemedikleri
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {disliked.map((x) => (
                <Tag key={x} label={x} />
              ))}
            </View>
          </View>
        )}
        {client.dietaryNotes ? <Muted>Not: {client.dietaryNotes}</Muted> : null}
      </ClinicCard>

      <ClinicCard>
        <SectionTitle>Kişisel Bilgiler</SectionTitle>
        <Info label="Cinsiyet" value={client.gender ? GENDER_LABELS_TR[client.gender] : "—"} />
        <Info
          label="Doğum tarihi"
          value={client.birthDate ? client.birthDate.split("-").reverse().join(".") : "—"}
        />
        <Info label="Boy" value={client.heightCm ? `${nf0.format(client.heightCm)} cm` : "—"} />
        <Info
          label="Aktivite"
          value={client.activityLevel ? ACTIVITY_LEVEL_LABELS_TR[client.activityLevel] : "—"}
        />
        <Info label="Telefon" value={client.phone ?? "—"} />
        <Info label="E-posta" value={client.email} />
        <Info
          label="Günlük hedef"
          value={`${nf0.format(client.targets.kcal)} kcal · ${nf1.format(client.targets.waterMl / 1000)} L su`}
        />
      </ClinicCard>
    </View>
  );
}

function Stat({ icon, text }: { icon: "droplet" | "activity" | "moon"; text: string }) {
  return (
    <View style={[cs.row, { flex: 1, gap: 4 }]}>
      <Feather name={icon} size={11} color={clinic.goldDark} />
      <Text className="font-sans text-text-primary" style={{ fontSize: 12 }} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={[cs.row, { justifyContent: "space-between", gap: 16 }]}>
      <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
        {label}
      </Text>
      <Text
        className="font-sans-medium text-text-primary"
        style={{ fontSize: 13, flexShrink: 1, textAlign: "right" }}
      >
        {value}
      </Text>
    </View>
  );
}
