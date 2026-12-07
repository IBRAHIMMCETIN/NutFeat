import { Feather } from "@expo/vector-icons";
import {
  APPOINTMENT_STATUS_LABELS_TR,
  APPOINTMENT_TYPE_LABELS_TR,
  formatAppointmentTr,
  type AppointmentStatus,
} from "@nutfeat/shared";
import type { AppointmentWithClient } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { Avatar } from "../../../components/Avatar";
import {
  ClinicButton,
  ClinicCard,
  ClinicHeader,
  ClinicScreen,
  EmptyBlock,
  ErrorNote,
  Loading,
  StatusPill,
  clinic,
  cs,
} from "../../../components/clinic/ClinicUI";
import { useAuth } from "../../../lib/auth";
import { groupAppointments } from "../../../lib/clinic";
import { successHaptic } from "../../../lib/haptics";

const DAY = 86_400_000;
const statusTone = (s: AppointmentStatus) =>
  s === "COMPLETED" ? "success" : s === "CANCELLED" ? "danger" : "warning";

function AppointmentCard({ a }: { a: AppointmentWithClient }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const update = useMutation({
    mutationFn: (status: AppointmentStatus) => api.updateAppointment(a.clientId, a.appointmentId, { status }),
    onSuccess: () => {
      successHaptic();
      void qc.invalidateQueries({ queryKey: ["clinic-appointments"] });
    },
  });
  const when = formatAppointmentTr(a.scheduledAt);
  const confirmCancel = () =>
    Alert.alert(
      "Randevuyu iptal et",
      `${a.clientName} — ${when.shortDate} ${when.time} randevusu iptal edilsin mi?`,
      [
        { text: "Vazgeç", style: "cancel" },
        { text: "İptal Et", style: "destructive", onPress: () => update.mutate("CANCELLED") },
      ],
    );
  return (
    <ClinicCard>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${a.clientName} danışan detayı`}
        onPress={() => router.push(`/clinic/client/${a.clientId}` as never)}
        style={cs.row}
      >
        <View
          style={{
            width: 58,
            alignItems: "center",
            borderRadius: 14,
            backgroundColor: clinic.bg,
            paddingVertical: 8,
          }}
        >
          <Text className="font-serif" style={{ fontSize: 18, color: clinic.goldDark }}>
            {when.time}
          </Text>
          <Text className="font-sans text-text-secondary" style={{ fontSize: 10 }}>
            {a.durationMinutes} dk
          </Text>
        </View>
        <Avatar name={a.clientName} uri={a.clientAvatarUrl} size="sm" />
        <View style={{ flex: 1, gap: 2 }}>
          <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 15 }} numberOfLines={1}>
            {a.clientName}
          </Text>
          <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }} numberOfLines={1}>
            {when.shortDate} · {APPOINTMENT_TYPE_LABELS_TR[a.type]}
            {a.location ? ` · ${a.location}` : ""}
          </Text>
        </View>
        <StatusPill label={APPOINTMENT_STATUS_LABELS_TR[a.status]} tone={statusTone(a.status)} />
      </Pressable>
      {a.notes ? (
        <Text className="font-sans text-text-secondary" style={{ fontSize: 12 }}>
          {a.notes}
        </Text>
      ) : null}
      <ErrorNote error={update.error} />
      {a.status === "SCHEDULED" && (
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {a.type === "ONLINE" && a.meetingUrl ? (
            <ClinicButton
              compact
              title="Görüşmeye Katıl"
              icon="video"
              variant="secondary"
              onPress={() => void Linking.openURL(a.meetingUrl!)}
            />
          ) : null}
          <ClinicButton
            compact
            title="Tamamlandı"
            icon="check"
            loading={update.isPending && update.variables === "COMPLETED"}
            onPress={() => update.mutate("COMPLETED")}
          />
          <ClinicButton compact title="İptal" icon="x" variant="danger" onPress={confirmCancel} />
        </View>
      )}
      {a.status !== "SCHEDULED" && (
        <View style={{ flexDirection: "row" }}>
          <ClinicButton
            compact
            title="Planlıya Geri Al"
            icon="rotate-ccw"
            variant="secondary"
            onPress={() => update.mutate("SCHEDULED")}
          />
        </View>
      )}
    </ClinicCard>
  );
}

function Group({ title, items }: { title: string; items: AppointmentWithClient[] }) {
  if (!items.length) return null;
  return (
    <View style={{ gap: 10 }}>
      <Text
        className="font-sans-semibold uppercase text-accent-gold-dark"
        style={{ fontSize: 11, letterSpacing: 2 }}
      >
        {title} · {items.length}
      </Text>
      {items.map((a) => (
        <AppointmentCard key={a.appointmentId} a={a} />
      ))}
    </View>
  );
}

/** Randevular: bugünkü ve yaklaşan (30 gün) randevular, durum güncelleme ve yeni randevu. */
export default function ClinicAppointmentsScreen() {
  const { api } = useAuth();
  const router = useRouter();
  const q = useQuery({
    queryKey: ["clinic-appointments"],
    refetchInterval: 120_000,
    queryFn: () => {
      const now = Date.now();
      return api.appointments({
        from: new Date(now - 2 * DAY).toISOString(),
        to: new Date(now + 30 * DAY).toISOString(),
      });
    },
  });
  const g = groupAppointments(q.data?.items ?? [], new Date());
  const todayOpen = g.today.filter((a) => a.status === "SCHEDULED").length;

  return (
    <ClinicScreen
      header={
        <ClinicHeader
          eyebrow={q.data ? `Bugün ${todayOpen} planlı randevu` : "Takvim"}
          title="Randevular"
          right={
            <Pressable
              onPress={() => router.push("/clinic/new-appointment" as never)}
              accessibilityRole="button"
              accessibilityLabel="Yeni randevu"
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: clinic.goldDark,
              }}
            >
              <Feather name="plus" size={20} color="#FFF" />
            </Pressable>
          }
        />
      }
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      <ErrorNote error={q.error} />
      {q.isLoading && <Loading />}
      {q.isSuccess && q.data.items.length === 0 && (
        <EmptyBlock icon="calendar" title="Yaklaşan randevu yok">
          Sağ üstteki + ile danışanınız için yüz yüze veya online randevu oluşturun.
        </EmptyBlock>
      )}
      <Group title="Bugün" items={g.today} />
      <Group title="Yaklaşan" items={g.upcoming} />
      <Group title="Geçmiş" items={g.past} />
    </ClinicScreen>
  );
}
