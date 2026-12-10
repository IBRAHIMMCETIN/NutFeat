import type { ClientProfile } from "@nutfeat/shared";
import { useQueryClient } from "@tanstack/react-query";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { MeasurementsPanel, invalidateMeasurementQueries } from "../../components/MeasurementsPanel";
import { ClientTopBar } from "../../components/ProfileAvatarButton";
import { Eyebrow, Heading, Screen } from "../../components/ui";
import { useClientId, useMe, useMeasurements } from "../../lib/queries";

/**
 * Danışan "Ölçümlerim": diyetisyenin Klinik Modu'nda gördüğü panelin aynısı — değişim özeti, BKİ,
 * alan seçmeli grafikler (kilo, yağ, kas, sıvı, iç organ yağı, BMR, çevre ölçüleri), segmental
 * analiz ve kronolojik geçmiş. Danışan kendi ev ölçümünü ekler/düzenler/siler; Tanita ve klinik
 * ölçümleri salt okunurdur.
 */
export default function MeasurementsScreen() {
  const clientId = useClientId();
  const qc = useQueryClient();
  const me = useMe();
  const { isRefetching } = useMeasurements();
  const profile = me.data?.profile as ClientProfile | null | undefined;

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen refreshing={isRefetching} onRefresh={() => invalidateMeasurementQueries(qc, clientId)}>
        <ClientTopBar />
        <View className="gap-1 pt-2">
          <Eyebrow>Gelişim</Eyebrow>
          <Heading className="text-3xl">Ölçümlerim</Heading>
        </View>
        <MeasurementsPanel clientId={clientId} audience="client" profile={profile} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
