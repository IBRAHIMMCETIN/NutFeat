import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MeshBackground } from "../components/MeshBackground";
import { Body, ErrorText, Field, PrimaryButton } from "../components/ui";
import { useAuth } from "../lib/auth";
import { errorHaptic, successHaptic } from "../lib/haptics";

/**
 * Giriş: üstte geniş boşlukta sade altın NutFeat logosu, arkada yavaş hareket eden fildişi/şampanya
 * ışıltı; alt yarıya sabitlenmiş ince kenarlıklı minimalist kart. Yalnızca davetli e-posta/şifre girişi.
 */
export default function LoginScreen() {
  const { signIn, completeNewPassword } = useAuth();
  const [step, setStep] = useState<"credentials" | "newPassword">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const outcome =
        step === "credentials" ? await signIn(email, password) : await completeNewPassword(newPassword);
      if (outcome === "newPasswordRequired") setStep("newPassword");
      if (outcome === "ok") successHaptic();
      if (outcome === "notClient") {
        errorHaptic();
        setError(new Error("Bu uygulama danışanlar içindir. Diyetisyenler web panelini kullanır."));
      }
    } catch (err) {
      errorHaptic();
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="flex-1 bg-ivory">
      <MeshBackground />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View className="flex-1 items-center justify-center px-8">
            <Text className="font-serif text-6xl">
              <Text className="text-accent-gold">Nut</Text>
              <Text className="text-champagne-gold">Feat</Text>
            </Text>
            <View className="my-4 h-px w-12 bg-champagne-gold/60" />
            <Text className="font-sans text-[11px] uppercase tracking-[3px] text-text-secondary">
              Beslenme, Dönüşüm & Başarı
            </Text>
          </View>

          <View className="mx-4 mb-4 gap-4 rounded-[28px] border border-hairline bg-offwhite/90 px-6 pb-6 pt-7">
            <View className="gap-1">
              <Text className="font-serif text-2xl text-text-primary">
                {step === "credentials" ? "Hoş geldiniz" : "Yeni şifre belirleyin"}
              </Text>
              <Body>
                {step === "credentials"
                  ? "Diyetisyeninizin davet e-postasındaki bilgilerle giriş yapın."
                  : "İlk girişiniz için geçici şifrenizi kalıcı bir şifreyle değiştirin."}
              </Body>
            </View>
            {step === "credentials" ? (
              <>
                <Field
                  label="E-posta"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Field
                  label="Şifre"
                  secureTextEntry
                  autoComplete="current-password"
                  value={password}
                  onChangeText={setPassword}
                />
              </>
            ) : (
              <Field
                label="Yeni şifre (en az 8 karakter, büyük/küçük harf ve rakam)"
                secureTextEntry
                autoComplete="new-password"
                value={newPassword}
                onChangeText={setNewPassword}
              />
            )}
            <ErrorText error={error} />
            <PrimaryButton
              title={step === "credentials" ? "Giriş Yap" : "Şifreyi Kaydet"}
              onPress={submit}
              loading={loading}
              disabled={step === "credentials" ? !email || !password : newPassword.length < 8}
            />
            <Body className="text-center text-[11px]">
              %100 reklamsız · Sağlık verileriniz KVKK kapsamında korunur
            </Body>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
