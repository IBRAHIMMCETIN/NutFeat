import type { ClientProfile } from "@nutfeat/shared";
import { MeasurementsPanel } from "../MeasurementsPanel";

/**
 * Danışan detayı "Tanita & Ölçümler": danışanın "Ölçümlerim" ekranıyla birebir aynı panel
 * (grafikler, özet kartları, geçmiş + detay) ve diyetisyene özel Tanita / kilo-çevre girişi,
 * düzenleme ve BMR tabanlı kalori önerisi.
 */
export function ClientMeasurements({
  clientId,
  profile,
}: {
  clientId: string;
  profile: Pick<ClientProfile, "heightCm" | "startWeightKg" | "targetWeightKg">;
}) {
  return <MeasurementsPanel clientId={clientId} audience="dietitian" profile={profile} />;
}
