import { Feather } from "@expo/vector-icons";
import { HEALTH_DATA_CONSENT_TEXT, KVKK_DISCLOSURE_TEXT } from "@nutfeat/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { LegalDocumentView } from "../components/LegalDocumentView";
import { Card, Eyebrow, Screen } from "../components/ui";

/** `/legal?doc=disclosure|health` — Aydınlatma Metni veya Açık Rıza Metni'nin tam hali. */
export default function LegalScreen() {
  const router = useRouter();
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const document = doc === "health" ? HEALTH_DATA_CONSENT_TEXT : KVKK_DISCLOSURE_TEXT;
  return (
    <Screen>
      <View className="flex-row items-start gap-3 pt-2">
        <Pressable onPress={() => router.back()} hitSlop={12} className="rounded-full p-1">
          <Feather name="chevron-left" size={24} color="#2B241E" />
        </Pressable>
        <View className="flex-1 gap-1">
          <Eyebrow>KVKK</Eyebrow>
          <Text className="font-serif text-2xl text-text-primary">{document.title}</Text>
        </View>
      </View>
      <Card>
        <LegalDocumentView doc={document} />
      </Card>
    </Screen>
  );
}
