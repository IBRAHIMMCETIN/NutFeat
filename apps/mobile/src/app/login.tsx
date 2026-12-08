import { useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  type TextInputInstance,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrandLogo } from "../components/Brand";
import { MeshBackground } from "../components/MeshBackground";
import { Body, ErrorText, Field, PrimaryButton } from "../components/ui";
import { useAuth } from "../lib/auth";
import { errorHaptic, successHaptic } from "../lib/haptics";

/**
 * Giriş: üstte geniş boşlukta resmi NutFeat marka logosu (tam logo, şeffaf), arkada yavaş hareket eden fildişi/şampanya
 * ışıltı; alt yarıya sabitlenmiş ince kenarlıklı minimalist kart. Yalnızca davetli e-posta/şifre girişi.
 *
 * Klavye: KeyboardAvoidingView ("padding") kartı klavyenin üstüne iter; ScrollView kalan alanda kaydırma sağlar.
 * "padding" iki platformda da güvenlidir: Android pencereyi zaten küçülttüyse (softwareKeyboardLayoutMode: resize)
 * hesaplanan çakışma 0 olur, edge-to-edge modda ise gerçek klavye yüksekliği kadar boşluk eklenir.
 * E-posta → "İleri" ile şifreye geçer, şifre → "Bitti" ile gönderir; boş alana dokunmak klavyeyi kapatır.
 */
export default function LoginScreen() {
  const { signIn, completeNewPassword } = useAuth();
  const [step, setStep] = useState<"credentials" | "newPassword">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const canSubmit = step === "credentials" ? !!email && !!password : newPassword.length >= 8;

  async function submit() {
    if (!canSubmit || loading) return;
    Keyboard.dismiss();
    setError(null);
    setLoading(true);
    try {
      const outcome =
        step === "credentials" ? await signIn(email, password) : await completeNewPassword(newPassword);
      if (outcome === "newPasswordRequired") setStep("newPassword");
      if (outcome === "ok") successHaptic();
      if (outcome === "unsupportedRole") {
        errorHaptic();
        setError(
          new Error("Bu hesap mobil uygulamada desteklenmiyor. Lütfen web yönetim panelini kullanın."),
        );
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
        <KeyboardAvoidingView className="flex-1" behavior="padding">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <Pressable
              className="min-h-[140px] flex-1 items-center justify-center px-8"
              onPress={Keyboard.dismiss}
              accessible={false}
            >
              <BrandLogo width={220} />
            </Pressable>

            <Pressable
              className="mx-4 mb-4 gap-4 rounded-[28px] border border-hairline bg-offwhite/90 px-6 pb-6 pt-7"
              onPress={Keyboard.dismiss}
              accessible={false}
            >
              <View className="gap-1">
                <Text className="font-serif text-2xl text-text-primary">
                  {step === "credentials" ? "Hoş geldiniz" : "Yeni şifre belirleyin"}
                </Text>
                <Body>
                  {step === "credentials"
                    ? "Danışan veya diyetisyen hesabınızla giriş yapın."
                    : "İlk girişiniz için geçici şifrenizi kalıcı bir şifreyle değiştirin."}
                </Body>
              </View>
              {step === "credentials" ? (
                <>
                  <Field
                    label="E-posta"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    value={email}
                    onChangeText={setEmail}
                  />
                  <Field
                    ref={passwordRef}
                    label="Şifre"
                    secureTextEntry
                    autoComplete="current-password"
                    textContentType="password"
                    returnKeyType="done"
                    onSubmitEditing={submit}
                    value={password}
                    onChangeText={setPassword}
                  />
                </>
              ) : (
                <Field
                  label="Yeni şifre (en az 8 karakter, büyük/küçük harf ve rakam)"
                  secureTextEntry
                  autoFocus
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                  onSubmitEditing={submit}
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
              )}
              <ErrorText error={error} />
              <PrimaryButton
                title={step === "credentials" ? "Giriş Yap" : "Şifreyi Kaydet"}
                onPress={submit}
                loading={loading}
                disabled={!canSubmit}
              />
              <Body className="text-center text-[11px]">
                %100 reklamsız · Sağlık verileriniz KVKK kapsamında korunur
              </Body>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
