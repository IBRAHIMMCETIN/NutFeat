import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Avatar } from "../../../components/Avatar";
import { ClientLabs } from "../../../components/clinic/ClientLabs";
import { ClientMeals } from "../../../components/clinic/ClientMeals";
import { ClientMeasurements } from "../../../components/clinic/ClientMeasurements";
import { ClientNotes } from "../../../components/clinic/ClientNotes";
import { ClientOverview } from "../../../components/clinic/ClientOverview";
import { ClientPhotos } from "../../../components/clinic/ClientPhotos";
import { ClientPlan } from "../../../components/clinic/ClientPlan";
import { ClientProfileSection } from "../../../components/clinic/ClientProfileSection";
import {
  Chip,
  ClinicButton,
  ClinicCard,
  ClinicHeader,
  ClinicScreen,
  ErrorNote,
  Loading,
  cs,
} from "../../../components/clinic/ClinicUI";
import { useAuth } from "../../../lib/auth";
import { goalLabel } from "../../../lib/clinic";

const SECTIONS = [
  { key: "overview", label: "Özet" },
  { key: "profile", label: "Profil & Anamnez" },
  { key: "meals", label: "Öğün İnceleme" },
  { key: "labs", label: "Tahliller" },
  { key: "plan", label: "Plan & Hedefler" },
  { key: "measurements", label: "Tanita & Ölçümler" },
  { key: "photos", label: "Gelişim Fotoğrafları" },
  { key: "notes", label: "Klinik Notlar" },
] as const;
type Section = (typeof SECTIONS)[number]["key"];

/**
 * Danışan Detayı: günlük takip, öğün inceleme & onay, tahlil değerlendirme, plan & hedef yönetimi,
 * Tanita ölçümleri, gelişim fotoğrafları (filigranlı) ve klinik notlar.
 */
export default function ClinicClientDetail() {
  const { clientId = "", section: initial } = useLocalSearchParams<{ clientId: string; section?: string }>();
  const { api } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [section, setSection] = useState<Section>(
    SECTIONS.some((s) => s.key === initial) ? (initial as Section) : "overview",
  );
  const client = useQuery({ queryKey: ["clinic-client", clientId], queryFn: () => api.getClient(clientId) });
  const c = client.data;

  return (
    <ClinicScreen
      header={<ClinicHeader back eyebrow="Danışan Detayı" title={c?.fullName ?? "Danışan"} />}
      refreshing={client.isRefetching}
      onRefresh={() => {
        void qc.invalidateQueries({ queryKey: ["clinic-client", clientId] });
        for (const k of [
          "clinic-summaries",
          "clinic-measurements",
          "clinic-photos",
          "clinic-plan",
          "clinic-notes",
          "clinic-meals",
          "clinic-labs",
          "clinic-clinical",
        ])
          void qc.invalidateQueries({ queryKey: [k, clientId] });
      }}
    >
      <ErrorNote error={client.error} />
      {client.isLoading && <Loading />}
      {c && (
        <>
          <ClinicCard>
            <View style={cs.row}>
              <Avatar name={c.fullName} uri={c.avatarUrl} size="lg" />
              <View style={{ flex: 1, gap: 3 }}>
                <Text className="font-serif text-text-primary" style={{ fontSize: 20 }} numberOfLines={2}>
                  {c.fullName}
                </Text>
                <Text className="font-sans text-text-secondary" style={{ fontSize: 13 }}>
                  {goalLabel(c.goal)} ·{" "}
                  {c.status === "ACTIVE" ? "Aktif" : c.status === "INVITED" ? "Davet edildi" : "Pasif"}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <ClinicButton
                  title="Mesaj"
                  icon="message-circle"
                  variant="secondary"
                  onPress={() => router.push(`/clinic/chat/${c.clientId}` as never)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <ClinicButton
                  title="Randevu"
                  icon="calendar"
                  variant="secondary"
                  onPress={() => router.push(`/clinic/new-appointment?clientId=${c.clientId}` as never)}
                />
              </View>
            </View>
          </ClinicCard>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {SECTIONS.map((s) => (
              <Chip
                key={s.key}
                label={s.label}
                active={section === s.key}
                onPress={() => setSection(s.key)}
              />
            ))}
          </ScrollView>

          {section === "overview" && <ClientOverview client={c} />}
          {section === "meals" && <ClientMeals clientId={c.clientId} />}
          {section === "labs" && <ClientLabs clientId={c.clientId} />}
          {section === "profile" && <ClientProfileSection client={c} />}
          {section === "measurements" && <ClientMeasurements clientId={c.clientId} profile={c} />}
          {section === "photos" && <ClientPhotos clientId={c.clientId} clientName={c.fullName} />}
          {section === "plan" && (
            <ClientPlan clientId={c.clientId} clientName={c.fullName} targets={c.targets} />
          )}
          {section === "notes" && <ClientNotes clientId={c.clientId} />}
        </>
      )}
    </ClinicScreen>
  );
}
