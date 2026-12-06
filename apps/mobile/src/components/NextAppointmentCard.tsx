import { Feather } from "@expo/vector-icons";
import { APPOINTMENT_TYPE_LABELS_TR, formatAppointmentTr, type Appointment } from "@nutfeat/shared";
import { Linking, Pressable, Text, View } from "react-native";
import { Body, Card } from "./ui";

/** Ana ekran: yaklaşan sonraki randevu (tarih, saat, yüz yüze/online etiketi, görüşme linki). */
export function NextAppointmentCard({ appointment: a }: { appointment: Appointment }) {
  const { date, time } = formatAppointmentTr(a.scheduledAt);
  const online = a.type === "ONLINE";
  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-sans text-[11px] uppercase tracking-[1.5px] text-accent-gold-dark">
          Sonraki Randevunuz
        </Text>
        <View className="flex-row items-center gap-1 rounded-full bg-champagne px-2.5 py-1">
          <Feather name={online ? "video" : "map-pin"} size={12} color="#9C7A47" />
          <Text className="font-sans-medium text-[11px] text-accent-gold-dark">
            {APPOINTMENT_TYPE_LABELS_TR[a.type]}
          </Text>
        </View>
      </View>
      <View className="flex-row items-center gap-4">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-champagne">
          <Feather name="calendar" size={22} color="#B89356" />
        </View>
        <View className="flex-1">
          <Text className="font-serif text-2xl tabular-nums text-text-primary">{time}</Text>
          <Body className="text-xs">
            {date} · {a.durationMinutes} dk
          </Body>
        </View>
      </View>
      {a.location && !online && (
        <View className="flex-row items-start gap-2">
          <Feather name="map-pin" size={14} color="#6B6056" style={{ marginTop: 2 }} />
          <Body className="flex-1 text-xs">{a.location}</Body>
        </View>
      )}
      {a.notes && <Body className="text-xs italic">{a.notes}</Body>}
      {online && a.meetingUrl && (
        <Pressable
          onPress={() => void Linking.openURL(a.meetingUrl!)}
          accessibilityRole="link"
          className="flex-row items-center justify-center gap-2 rounded-full bg-accent-gold-dark py-3 active:opacity-80"
        >
          <Feather name="video" size={16} color="#FFFFFF" />
          <Text className="font-sans-medium text-sm text-white">Online görüşmeye katıl</Text>
        </Pressable>
      )}
    </Card>
  );
}
