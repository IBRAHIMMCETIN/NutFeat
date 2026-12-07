import { Feather } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Body, Card, ErrorText, Eyebrow, Heading, PrimaryButton, Screen } from "../components/ui";
import { CONSENT_POLICY_VERSION } from "@nutfeat/shared";
import { useRouter } from "expo-router";
import { useAuth } from "../lib/auth";

/**
 * Onay metni sürümü (API onay defterine her rıza ayrı kayıt olarak işlenir).
 * Metinler canlıya çıkmadan önce hukuk danışmanı tarafından gözden geçirilmelidir.
 */
const POLICY_VERSION = CONSENT_POLICY_VERSION;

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
  const router = useRouter();
  const readFull = (doc: "disclosure" | "health") => (
    <Pressable onPress={() => router.push(`/legal?doc=${doc}`)} hitSlop={8} className="self-start py-1">
      <Text className="font-sans-medium text-sm text-accent-gold-dark underline">Tam metni oku</Text>
    </Pressable>
  );
  const qc = useQueryClient();
  // Hiçbir kutu ön işaretli değildir; kullanıcı her birini bilerek işaretler.
  const [disclosure, setDisclosure] = useState(false);
  const [terms, setTerms] = useState(false);
  const [healthConsent, setHealthConsent] = useState(false);

  const accept = useMutation({
    mutationFn: () =>
      api.kvkkConsent({
        disclosureVersion: POLICY_VERSION,
        explicitConsentVersion: POLICY_VERSION,
        accepted: true,
        termsAccepted: true,
        healthDataExplicit: true,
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
          Beslenme kayıtlarınız, öğün fotoğraflarınız, Tanita ölçümleriniz, beslenme
          tercihleriniz/alerjenleriniz, Apple Health / Health Connect verileriniz ve sizin ya da
          diyetisyeninizin paylaştığı laboratuvar/kan tahlili sonuçlarınız 6698 sayılı KVKK kapsamında özel
          nitelikli kişisel veri (sağlık verisi) olarak işlenir. Verileriniz yalnızca diyetisyeninizle
          paylaşılır, Avrupa Birliği'ndeki (Stockholm) şifreli sunucularda saklanır ve hiçbir reklam amacıyla
          kullanılmaz. Fotoğraf ve tahlilleriniz herkese açık bağlantılarla paylaşılmaz.
        </Body>
        {readFull("disclosure")}
      </Card>
      <Card className="gap-4">
        <Check checked={disclosure} onToggle={() => setDisclosure((v) => !v)}>
          Aydınlatma Metni'ni okudum ve anladım.
        </Check>
        <Check checked={terms} onToggle={() => setTerms((v) => !v)}>
          Kullanım Koşulları'nı kabul ediyorum.
        </Check>
      </Card>
      <Card className="gap-3">
        <Text className="font-serif text-lg text-text-primary">
          Özel Nitelikli Sağlık Verilerinin İşlenmesi ve Bulut Altyapısında Barındırılmasına İlişkin Açık Rıza
        </Text>
        <Body className="leading-5">
          Öğün kayıtlarınız, antropometrik/Tanita ölçümleriniz, laboratuvar/kan tahlili sonuçlarınız ve
          biyokimyasal değerleriniz, beslenme tercihleriniz/alerjenleriniz, uyku/su/takviye bilgileriniz ve
          Apple Health / Health Connect verileriniz KVKK m.6 kapsamında özel nitelikli sağlık verisidir. Bu
          veriler, beslenme danışmanlığı hizmetinin yürütülmesi amacıyla diyetisyeniniz tarafından işlenir ve
          Amazon Web Services (AWS) Avrupa Birliği - Stockholm bölgesindeki şifreli sunucularda barındırılır.
          Bu onay ayrı ve isteğe bağlıdır; ancak onay verilmeden hiçbir sağlık verisi kaydedilemez.
        </Body>
        {readFull("health")}
        <Check checked={healthConsent} onToggle={() => setHealthConsent((v) => !v)}>
          Özel nitelikli sağlık verilerimin yukarıda açıklanan amaçla işlenmesine ve bulut altyapısında
          barındırılmasına açık rıza veriyorum.
        </Check>
      </Card>
      <ErrorText error={accept.error} />
      <PrimaryButton
        title="Onayla ve Devam Et"
        onPress={() => accept.mutate()}
        loading={accept.isPending}
        disabled={!disclosure || !terms || !healthConsent}
      />
      <Pressable onPress={() => void signOut()} className="items-center py-2">
        <Text className="font-sans text-sm text-text-secondary">Çıkış yap</Text>
      </Pressable>
    </Screen>
  );
}
