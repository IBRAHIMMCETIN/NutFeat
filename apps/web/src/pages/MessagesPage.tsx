import { useQuery } from "@tanstack/react-query";
import { ExternalLink, MessageCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { ClientMessages } from "../components/ClientMessages";
import { Card, EmptyState, ErrorNote, PageHeader } from "../components/ui";
import { useApi } from "../lib/auth";
import { fmtThreadTime } from "../lib/messages";

/**
 * Diyetisyenin mesaj kutusu: solda son mesaja göre sıralı konuşmalar (okunmamış rozetleriyle),
 * sağda seçili danışanla sohbet + emoji seçicili yazma kutusu.
 */
export function MessagesPage() {
  const api = useApi();
  const [params, setParams] = useSearchParams();
  const q = useQuery({
    queryKey: ["message-threads"],
    queryFn: () => api.messageThreads(),
    refetchInterval: 30_000,
  });
  const items = q.data?.items ?? [];
  const selectedId = params.get("c") ?? items[0]?.clientId ?? null;
  const selected = items.find((t) => t.clientId === selectedId) ?? null;

  return (
    <>
      <PageHeader eyebrow="İletişim" title="Mesajlar" />
      <ErrorNote error={q.error} />
      {!q.isLoading && items.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={<MessageCircle className="h-5 w-5" />} title="Henüz mesaj yok">
            Danışanlarınız mobil uygulamadan “Diyetisyenime Yaz” ile size yazdığında konuşmalar burada
            listelenir.
          </EmptyState>
        </Card>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Card className="divide-y divide-hairline overflow-hidden">
            {items.map((t) => {
              const active = t.clientId === selectedId;
              return (
                <button
                  key={t.clientId}
                  type="button"
                  onClick={() => setParams({ c: t.clientId }, { replace: true })}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center gap-4 px-5 py-4 text-left transition ${
                    active ? "bg-champagne" : "hover:bg-bg-elevated/50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm ${t.unreadByDietitian > 0 ? "font-semibold" : "font-medium"} text-text-primary`}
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
                </button>
              );
            })}
          </Card>
          {selected && (
            <div className="min-w-0 space-y-2">
              <div className="flex justify-end">
                <Link
                  to={`/clients/${selected.clientId}`}
                  className="inline-flex items-center gap-1.5 text-xs text-champagne-gold hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> {selected.clientName} profilini aç
                </Link>
              </div>
              <ClientMessages
                key={selected.clientId}
                clientId={selected.clientId}
                clientName={selected.clientName}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
