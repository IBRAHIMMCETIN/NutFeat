import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { Body, Card, ErrorText, Field, PrimaryButton, Screen } from "../components/ui";
import { useAuth } from "../lib/auth";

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
      if (outcome === "notClient") {
        setError(new Error("Bu uygulama danışanlar içindir. Diyetisyenler web panelini kullanır."));
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <View className="items-center pb-4 pt-16">
          <Text className="font-serif text-6xl">
            <Text className="text-accent-gold">Nut</Text>
            <Text className="text-accent-gold-dark">Feat</Text>
          </Text>
          <Text className="mt-2 font-sans text-[11px] uppercase tracking-[3px] text-text-secondary">
            Beslenme, Dönüşüm & Başarı
          </Text>
        </View>
        <Card className="gap-4">
          <Text className="font-serif text-2xl text-text-primary">
            {step === "credentials" ? "Hoş geldiniz" : "Yeni şifre belirleyin"}
          </Text>
          <Body>
            {step === "credentials"
              ? "Diyetisyeninizin gönderdiği davet e-postasındaki bilgilerle giriş yapın."
              : "İlk girişiniz için geçici şifrenizi kalıcı bir şifreyle değiştirin."}
          </Body>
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
        </Card>
        <Body className="text-center text-xs">
          %100 reklamsız · Sağlık verileriniz KVKK kapsamında korunur
        </Body>
      </Screen>
    </KeyboardAvoidingView>
  );
}
