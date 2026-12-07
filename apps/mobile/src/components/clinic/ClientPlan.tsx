import { MEAL_TYPE_LABELS_TR, planDisplayTitle } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useQuery } from "@tanstack/react-query";
import { Text, View } from "react-native";
import { useAuth } from "../../lib/auth";
import {
  ClinicCard,
  EmptyBlock,
  ErrorNote,
  Loading,
  Muted,
  SectionTitle,
  StatusPill,
  clinic,
  cs,
} from "./ClinicUI";

const nf0 = new Intl.NumberFormat("tr-TR");
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const longDate = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));

/** Danışan detayı "Plan": aktif diyet planı (öğün saatleri, hedef kaloriler, besinler). Düzenleme web panelindedir. */
export function ClientPlan({ clientId, clientName }: { clientId: string; clientName: string }) {
  const { api } = useAuth();
  const plan = useQuery({
    queryKey: ["clinic-plan", clientId],
    queryFn: async () => {
      try {
        return await api.activeDietPlan(clientId);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
  if (plan.isLoading) return <Loading />;
  if (plan.error) return <ErrorNote error={plan.error} />;
  const p = plan.data;
  if (!p) {
    return (
      <EmptyBlock icon="calendar" title="Henüz aktif diyet planı yok">
        Öğün saatli ve kalori hedefli planı web panelindeki Plan Editörü ile yazabilirsiniz; yayınlandığında
        danışanın ekranına anında düşer.
      </EmptyBlock>
    );
  }
  const t = p.dailyTargets;
  return (
    <View style={{ gap: 16 }}>
      <ClinicCard>
        <Text className="font-serif text-text-primary" style={{ fontSize: 21 }}>
          {planDisplayTitle(p.title, clientName)}
        </Text>
        <Muted>{longDate(p.startDate)} tarihinden itibaren</Muted>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {[
            ["Kalori", `${nf0.format(t.kcal)} kcal`],
            ["Protein", `${nf0.format(t.protein)} g`],
            ["Karb.", `${nf0.format(t.carbs)} g`],
            ["Yağ", `${nf0.format(t.fat)} g`],
          ].map(([k, v]) => (
            <View
              key={k}
              style={{ flex: 1, borderRadius: 14, backgroundColor: clinic.bg, padding: 8, gap: 2 }}
            >
              <Text className="font-sans text-text-secondary" style={{ fontSize: 10 }}>
                {k}
              </Text>
              <Text
                className="font-sans-semibold text-text-primary"
                style={{ fontSize: 12 }}
                numberOfLines={1}
              >
                {v}
              </Text>
            </View>
          ))}
        </View>
        {p.notes ? <Muted>{p.notes}</Muted> : null}
      </ClinicCard>
      {[...p.meals]
        .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime))
        .map((m) => (
          <ClinicCard key={m.type}>
            <SectionTitle action={<StatusPill label={`${nf0.format(m.targetKcal)} kcal`} />}>
              {m.scheduledTime} · {MEAL_TYPE_LABELS_TR[m.type]}
            </SectionTitle>
            {m.items.length === 0 && <Muted>Besin eklenmemiş.</Muted>}
            {m.items.map((it, i) => (
              <View key={`${it.name}-${i}`} style={[cs.row, { justifyContent: "space-between" }]}>
                <Text className="font-sans text-text-primary" style={{ fontSize: 14, flex: 1 }}>
                  {it.name}
                </Text>
                <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
                  {nf1.format(it.grams)} {it.measure === "ml" ? "ml" : "g"}
                  {it.macros ? ` · ${nf0.format(it.macros.kcal)} kcal` : ""}
                </Text>
              </View>
            ))}
            {m.note ? <Muted>{m.note}</Muted> : null}
          </ClinicCard>
        ))}
      <Muted>Plan düzenleme ve PDF çıktısı web panelindeki Plan Editörü'nden yapılır.</Muted>
    </View>
  );
}
