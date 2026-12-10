import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Pressable } from "react-native";
import { ChatThread } from "../../../components/ChatThread";
import { clinic } from "../../../components/clinic/ClinicUI";
import { useAuth } from "../../../lib/auth";

/** Klinik Modu: danışanla 1-1 mesajlaşma (2 sn canlı yoklama; açıkken gelenler okundu sayılır). */
export default function ClinicChatScreen() {
  const { clientId = "" } = useLocalSearchParams<{ clientId: string }>();
  const { api } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const client = useQuery({ queryKey: ["clinic-client", clientId], queryFn: () => api.getClient(clientId) });
  const name = client.data?.fullName ?? "Danışan";
  return (
    <ChatThread
      clientId={clientId}
      viewer="DIETITIAN"
      eyebrow="Danışan Mesajları"
      title={name}
      avatar={client.data ? { name, uri: client.data.avatarUrl } : null}
      background={clinic.bg}
      emptyTitle={`${name} ile sohbet`}
      emptyText="Danışanınıza öğünleri, planı veya randevusu hakkında yazın; mesajınız anında bildirim olarak iletilir."
      onMarkedRead={() => void qc.invalidateQueries({ queryKey: ["message-threads"] })}
      headerRight={
        <Pressable
          onPress={() => router.push(`/clinic/client/${clientId}` as never)}
          accessibilityLabel="Danışan detayını aç"
          hitSlop={8}
          style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
        >
          <Feather name="user" size={20} color={clinic.goldDark} />
        </Pressable>
      }
    />
  );
}
