import { compareMeasurementsChronologically, type ClientProfile } from "@nutfeat/shared";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../lib/auth";
import { ClientProfileForm } from "../ClientProfileForm";

/**
 * Danışan detayı "Profil & Anamnez": diyetisyen danışanın kişisel bilgilerini, antropometrik temel
 * bilgilerini (boy, başlangıç/hedef kilo, yaş, cinsiyet), klinik anamnez/alerji notlarını ve günlük
 * su/adım hedeflerini düzenler. Kayıt danışanın kendi profil ekranıyla aynı uca yazılır.
 */
export function ClientProfileSection({ client }: { client: ClientProfile }) {
  const { api } = useAuth();
  const measurements = useQuery({
    queryKey: ["clinic-measurements", client.clientId],
    queryFn: () => api.measurements(client.clientId),
  });
  const latest = [...(measurements.data?.items ?? [])].sort(compareMeasurementsChronologically).at(-1);
  return (
    <ClientProfileForm
      audience="dietitian"
      clientId={client.clientId}
      profile={client}
      latestWeightKg={latest?.weightKg ?? null}
    />
  );
}
