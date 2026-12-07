import {
  APPOINTMENT_TYPE_LABELS_TR,
  CreateAppointmentInputSchema,
  type AppointmentType,
} from "@nutfeat/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { ClientPicker } from "../../components/clinic/ClientPicker";
import {
  Chip,
  ClinicButton,
  ClinicCard,
  ClinicField,
  ClinicHeader,
  ClinicScreen,
  ErrorNote,
  clinic,
  cs,
} from "../../components/clinic/ClinicUI";
import { useAuth } from "../../lib/auth";
import { localDateTimeToIso, trDateOf } from "../../lib/clinic";
import { successHaptic } from "../../lib/haptics";

const DURATIONS = [30, 45, 60, 90];

/** Yeni randevu: danışan, tarih/saat (cihaz saati), süre, tür (yüz yüze / online), konum veya link ve not. */
export default function NewAppointmentScreen() {
  const params = useLocalSearchParams<{ clientId?: string }>();
  const { api } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const [clientId, setClientId] = useState(params.clientId ?? "");
  const [pickedName, setPickedName] = useState("");
  const [picking, setPicking] = useState(false);
  const tomorrow = new Date(Date.now() + 86_400_000);
  const [date, setDate] = useState(trDateOf(tomorrow));
  const [time, setTime] = useState("10:00");
  const [duration, setDuration] = useState(45);
  const [type, setType] = useState<AppointmentType>("IN_PERSON");
  const [place, setPlace] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const client = useQuery({
    queryKey: ["clinic-client", clientId],
    enabled: !!clientId && !pickedName,
    queryFn: () => api.getClient(clientId),
  });
  const clientName = pickedName || client.data?.fullName || "";

  const create = useMutation({
    mutationFn: (input: Parameters<typeof api.createAppointment>[1]) =>
      api.createAppointment(clientId, input),
    onSuccess: () => {
      successHaptic();
      void qc.invalidateQueries({ queryKey: ["clinic-appointments"] });
      router.back();
    },
  });

  function submit() {
    setFormError(null);
    if (!clientId) return setFormError("Lütfen bir danışan seçin.");
    const scheduledAt = localDateTimeToIso(date, time);
    if (!scheduledAt) return setFormError("Tarihi GG.AA.YYYY, saati SS:DD biçiminde girin.");
    if (Date.parse(scheduledAt) < Date.now() - 60_000)
      return setFormError("Geçmiş bir zamana randevu oluşturulamaz.");
    const parsed = CreateAppointmentInputSchema.safeParse({
      scheduledAt,
      durationMinutes: duration,
      type,
      ...(place.trim()
        ? type === "ONLINE"
          ? { meetingUrl: place.trim() }
          : { location: place.trim() }
        : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
    if (!parsed.success) return setFormError(parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin.");
    create.mutate(parsed.data);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ClinicScreen header={<ClinicHeader back eyebrow="Randevular" title="Yeni Randevu" />}>
        <ClientPicker
          visible={picking}
          title="Danışan Seç"
          onClose={() => setPicking(false)}
          onSelect={(c) => {
            setClientId(c.clientId);
            setPickedName(c.fullName);
            setPicking(false);
          }}
        />
        <ClinicCard>
          <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
            Danışan
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Danışan seç"
            onPress={() => setPicking(true)}
            style={[cs.input, cs.row, { justifyContent: "space-between" }]}
          >
            <Text
              className="font-sans"
              style={{ fontSize: 15, color: clientName ? clinic.text : clinic.muted }}
            >
              {clientName || "Danışan seçin"}
            </Text>
            <Text className="font-sans-medium" style={{ color: clinic.goldDark, fontSize: 13 }}>
              Değiştir
            </Text>
          </Pressable>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <ClinicField
              label="Tarih (GG.AA.YYYY)"
              value={date}
              onChangeText={setDate}
              keyboardType="numbers-and-punctuation"
            />
            <ClinicField
              label="Saat (SS:DD)"
              value={time}
              onChangeText={setTime}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
            Süre
          </Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {DURATIONS.map((d) => (
              <Chip key={d} label={`${d} dk`} active={duration === d} onPress={() => setDuration(d)} />
            ))}
          </View>
          <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
            Görüşme türü
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["IN_PERSON", "ONLINE"] as const).map((t) => (
              <Chip
                key={t}
                label={APPOINTMENT_TYPE_LABELS_TR[t]}
                active={type === t}
                onPress={() => setType(t)}
              />
            ))}
          </View>
          <ClinicField
            label={type === "ONLINE" ? "Görüşme linki (https://…)" : "Konum (isteğe bağlı)"}
            value={place}
            onChangeText={setPlace}
            autoCapitalize={type === "ONLINE" ? "none" : "sentences"}
            keyboardType={type === "ONLINE" ? "url" : "default"}
          />
          <ClinicField
            label="Not (isteğe bağlı)"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={1000}
          />
          {formError && <ErrorNote error={new Error(formError)} />}
          <ErrorNote error={create.error} />
          <ClinicButton title="Randevu Oluştur" icon="calendar" onPress={submit} loading={create.isPending} />
        </ClinicCard>
      </ClinicScreen>
    </KeyboardAvoidingView>
  );
}
