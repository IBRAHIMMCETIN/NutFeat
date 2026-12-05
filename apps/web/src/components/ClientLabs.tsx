import { useQuery } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { useApi } from "../lib/auth";
import { LabReviewCard } from "./LabReviewCard";
import { Bone } from "./Skeleton";
import { EmptyState, ErrorNote, SectionTitle } from "./ui";

/** Danışan profili: bu danışanın tüm tahlilleri, önizleme ve değerlendirme. */
export function ClientLabs({ clientId }: { clientId: string }) {
  const api = useApi();
  const { data, isLoading, error } = useQuery({
    queryKey: ["clientLabs", clientId],
    queryFn: () => api.labResults(clientId),
  });
  const items = data?.items ?? [];
  return (
    <section>
      <SectionTitle>Tahliller</SectionTitle>
      <ErrorNote error={error} />
      {isLoading && <Bone className="h-28 w-full" />}
      {!isLoading && items.length === 0 && (
        <EmptyState icon={<FlaskConical className="h-5 w-5" />} title="Henüz tahlil yüklenmedi">
          Danışan mobil uygulamadan tahlil yüklediğinde burada önizleyip değerlendirebilirsiniz.
        </EmptyState>
      )}
      <div className="space-y-4">
        {items.map((lab) => (
          <LabReviewCard key={lab.labId} lab={lab} />
        ))}
      </div>
    </section>
  );
}
