import { Pressable, Text, View } from "react-native";
import { Eyebrow, Heading, Placeholder, Screen } from "../../components/ui";
import { useAuth } from "../../lib/auth";

export default function LabsScreen() {
  const { signOut } = useAuth();
  return (
    <Screen>
      <View className="gap-1 pt-2">
        <Eyebrow>Sağlık</Eyebrow>
        <Heading className="text-3xl">Tahlil & Takviye</Heading>
      </View>
      <Placeholder title="Tahlil yükleme yakında">
        Tahlillerinizi PDF veya fotoğraf olarak yükleyebilecek, diyetisyeninizin yorumlarını ve günlük takviye
        listenizi buradan takip edebileceksiniz.
      </Placeholder>
      <Pressable onPress={() => void signOut()} className="items-center py-3">
        <Text className="font-sans text-sm text-text-secondary">Çıkış yap</Text>
      </Pressable>
    </Screen>
  );
}
