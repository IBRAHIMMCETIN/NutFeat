import type { ClientProfile } from "@nutfeat/shared";
import { Pressable, Text, View } from "react-native";
import { DietaryPreferencesForm, draftOf, useSaveDietary } from "../components/DietaryPreferencesForm";
import { Body, Card, ErrorText, Eyebrow, Heading, Screen } from "../components/ui";
import { useMe } from "../lib/queries";

/**
 * İlk kurulum adımı (KVKK onayından sonra): Beslenme Tercihleri & Alerjenler.
 * "Şimdilik atla" mevcut bilgileri değiştirmeden adımı tamamlar; sonradan Profilim'den güncellenebilir.
 * Yönlendirme `_layout.tsx` içindeki AuthGate'tedir (`dietaryOnboardingRequired`).
 */
export default function DietarySetupScreen() {
  const me = useMe();
  const profile = me.data?.profile as ClientProfile | null | undefined;
  const skip = useSaveDietary();

  return (
    <Screen>
      <View className="gap-2 pt-6">
        <Eyebrow>Hoş geldiniz · Son adım</Eyebrow>
        <Heading className="text-3xl">Beslenme Tercihleri & Alerjenler</Heading>
        <Body className="leading-5">
          Diyetisyeniniz listenizi hazırlarken beslenme tarzınızı, alerjenlerinizi ve tüketmek istemediğiniz
          besinleri dikkate alır. Bu adımı atlayıp daha sonra Profilim'den de doldurabilirsiniz.
        </Body>
      </View>
      <Card>
        <DietaryPreferencesForm
          profile={profile}
          submitTitle="Kaydet ve Devam Et"
          footer={() => (
            <View className="gap-2">
              <ErrorText error={skip.error} />
              <Pressable
                accessibilityRole="button"
                disabled={skip.isPending}
                onPress={() => skip.mutate(draftOf(profile))}
                className="items-center py-2"
              >
                <Text className="font-sans-medium text-sm text-text-secondary">
                  {skip.isPending ? "Geçiliyor…" : "Şimdilik atla"}
                </Text>
              </Pressable>
            </View>
          )}
        />
      </Card>
    </Screen>
  );
}
