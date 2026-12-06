import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Link } from "react-router";
import { Card, EmptyState, ErrorNote, PageHeader } from "../components/ui";
import { useApi } from "../lib/auth";
import { fmtThreadTime } from "../lib/messages";

/** Diyetisyenin mesaj kutusu: son mesaja göre sıralı konuşmalar, okunmamış rozetleriyle. */
export function MessagesPage() {
  const api = useApi();
  const q = useQuery({
    queryKey: ["message-threads"],
    queryFn: () => api.messageThreads(),
    refetchInterval: 30_000,
  });
  const items = q.data?.items ?? [];

  return (
    <>
      <PageHeader eyebrow="İletişim" title="Mesajlar" />
      <ErrorNote error={q.error} />
      <Card className="divide-y divide-hairline">
        {!q.isLoading && items.length === 0 && (
          <div className="p-6">
            <EmptyState icon={<MessageCircle className="h-5 w-5" />} title="Henüz mesaj yok">
              Danışanlarınız mobil uygulamadan “Diyetisyenime Yaz” ile size yazdığında konuşmalar burada
              listelenir.
            </EmptyState>
          </div>
        )}
        {items.map((t) => (
          <Link
            key={t.clientId}
            to={`/clients/${t.clientId}#messages`}
            className="flex items-center gap-4 px-6 py-4 transition hover:bg-bg-elevated/50"
          >
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm ${t.unreadByDietitian > 0 ? "font-semibold" : "font-medium"} text-text-primary`}
              >
                {t.clientName}
              </p>
              <p className="truncate text-sm text-text-secondary">
                {t.lastSenderRole === "DIETITIAN" ? "Siz: " : ""}
                {t.lastMessageText}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-xs text-text-secondary">{fmtThreadTime(t.lastMessageAt)}</span>
              {t.unreadByDietitian > 0 && (
                <span className="min-w-5 rounded-full bg-status-danger px-1.5 text-center text-[11px] font-semibold leading-5 text-white">
                  {t.unreadByDietitian}
                </span>
              )}
            </div>
          </Link>
        ))}
      </Card>
    </>
  );
}
