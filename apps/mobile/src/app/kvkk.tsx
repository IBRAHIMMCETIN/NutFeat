import { Feather } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Body, Card, ErrorText, Eyebrow, Heading, PrimaryButton, Screen } from "../components/ui";
import { useAuth } from "../lib/auth";

/** Metinler taslaktır; canlıya çıkmadan önce hukuk danışmanı tarafından güncellenecektir. */
const DISCLOSURE_VERSION = "1.0-taslak";
const EXPLICIT_CONSENT_VERSION = "1.0-taslak";

function Check({
  checked,
  onToggle,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  children: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      className="flex-row gap-3"
    >
      <View
        className={`mt-0.5 h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 ${checked ? "border-accent-gold-dark bg-accent-gold-dark" : "border-accent-gold bg-white"}`}
      >
        {checked && <Feather name="check" size={14} color="#FFFFFF" />}
      </View>
      <Text className="flex-1 font-sans text-sm leading-5 text-text-primary">{children}</Text>
    </Pressable>
  );
}

export default function KvkkScreen() {
  const { api, signOut } = useAuth();
  const qc = useQueryClient();
  const [disclosure, setDisclosure] = useState(false);
  const [consent, setConsent] = useState(false);

  const accept = useMutation({
    mutationFn: () =>
      api.kvkkConsent({
        disclosureVersion: DISCLOSURE_VERSION,
        explicitConsentVersion: EXPLICIT_CONSENT_VERSION,
        accepted: true,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  return (
    <Screen>
      <View className="gap-2 pt-6">
        <Eyebrow>Gizlilik & Sağlık Verisi</Eyebrow>
        <Heading className="text-3xl">Verileriniz güvende</Heading>
      </View>
      <Card className="gap-3">
        <Text className="font-serif text-lg text-text-primary">Aydınlatma Metni</Text>
        <Body className="leading-5">
          Beslenme kayıtlarınız, öğün fotoğraflarınız, Tanita ölçümleriniz ve tahlilleriniz 6698 sayılı KVKK
          kapsamında özel nitelikli kişisel veri (sağlık verisi) olarak işlenir. Verileriniz yalnızca
          diyetisyeninizle paylaşılır, Avrupa Birliği'ndeki (Stockholm) şifreli sunucularda saklanır ve hiçbir
          reklam amacıyla kullanılmaz. Fotoğraf ve tahlilleriniz herkese açık bağlantılarla paylaşılmaz.
        </Body>
      </Card>
      <Card className="gap-4">
        <Check checked={disclosure} onToggle={() => setDisclosure((v) => !v)}>
          Aydınlatma Metni'ni okudum ve anladım.
        </Check>
        <Check checked={consent} onToggle={() => setConsent((v) => !v)}>
          Sağlık verilerimin beslenme danışmanlığı hizmeti kapsamında diyetisyenim tarafından işlenmesine açık
          rıza veriyorum.
        </Check>
      </Card>
      <ErrorText error={accept.error} />
      <PrimaryButton
        title="Onayla ve Devam Et"
        onPress={() => accept.mutate()}
        loading={accept.isPending}
        disabled={!disclosure || !consent}
      />
      <Pressable onPress={() => void signOut()} className="items-center py-2">
        <Text className="font-sans text-sm text-text-secondary">Çıkış yap</Text>
      </Pressable>
    </Screen>
  );
}
