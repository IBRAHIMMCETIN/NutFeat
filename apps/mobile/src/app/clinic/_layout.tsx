import { Stack } from "expo-router";
import { clinic } from "../../components/clinic/ClinicUI";

/** Diyetisyen Klinik Modu: alt sekmeler + danışan detayı / sohbet / inceleme kuyruğu / plan editörü / yeni randevu yığını. */
export default function ClinicLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: clinic.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="client/[clientId]" />
      <Stack.Screen name="chat/[clientId]" />
      <Stack.Screen name="plan-editor/[clientId]" />
      <Stack.Screen name="reviews" />
      <Stack.Screen name="new-appointment" options={{ presentation: "modal" }} />
    </Stack>
  );
}
