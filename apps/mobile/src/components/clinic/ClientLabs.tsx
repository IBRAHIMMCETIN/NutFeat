import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { useAuth } from "../../lib/auth";
import { LabReviewCard } from "./LabReviewCard";
import { EmptyBlock, ErrorNote, Loading } from "./ClinicUI";

/** Danışan detayı "Tahliller": yüklenen PDF/görsel tahliller; bekleyenler önce, kartta değerlendirme. */
export function ClientLabs({ clientId }: { clientId: string }) {
  const { api } = useAuth();
  const q = useQuery({
    queryKey: ["clinic-labs", clientId],
    queryFn: () => api.labResults(clientId),
    // Dosya bağlantıları 5 dk geçerli: 4 dk'da bir tazelenir.
    refetchInterval: 4 * 60_000,
  });
  if (q.isLoading) return <Loading />;
  const items = [...(q.data?.items ?? [])].sort(
    (a, b) =>
      Number(b.status === "PENDING_REVIEW") - Number(a.status === "PENDING_REVIEW") ||
      b.testDate.localeCompare(a.testDate),
  );
  return (
    <View style={{ gap: 14 }}>
      <ErrorNote error={q.error} />
      {items.length === 0 ? (
        <EmptyBlock icon="file-text" title="Henüz tahlil yok">
          Danışan tahlil PDF'ini veya görselini mobil uygulamadan yüklediğinde burada incelemeye düşer.
        </EmptyBlock>
      ) : (
        items.map((l) => <LabReviewCard key={l.labId} lab={l} />)
      )}
    </View>
  );
}
