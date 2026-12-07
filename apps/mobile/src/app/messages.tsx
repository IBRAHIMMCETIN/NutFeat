import { useQueryClient } from "@tanstack/react-query";
import { ChatThread } from "../components/ChatThread";
import { useClientId, useMe } from "../lib/queries";

/** "Diyetisyenime Yaz": diyetisyen ile 1-1 sohbet. Ekran açıkken gelen mesajlar okundu sayılır. */
export default function MessagesScreen() {
  const qc = useQueryClient();
  const clientId = useClientId();
  const dietitian = useMe().data?.dietitian ?? null;
  return (
    <ChatThread
      clientId={clientId}
      viewer="CLIENT"
      eyebrow="Diyetisyenime Yaz"
      title={dietitian?.name ?? "Diyetisyeniniz"}
      avatar={dietitian ? { name: dietitian.name, uri: dietitian.avatarUrl } : null}
      emptyTitle="Diyetisyeninize yazın"
      emptyText="Öğünleriniz, planınız veya merak ettikleriniz için sorunuzu yazın; yanıtı geldiğinde bildirim alırsınız."
      onMarkedRead={() => {
        qc.setQueryData(["messages-unread", clientId], 0);
        void qc.invalidateQueries({ queryKey: ["notifications"] });
      }}
    />
  );
}
