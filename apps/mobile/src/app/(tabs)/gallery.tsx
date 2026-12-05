import { View } from "react-native";
import { Eyebrow, Heading, Placeholder, Screen } from "../../components/ui";

export default function GalleryScreen() {
  return (
    <Screen>
      <View className="gap-1 pt-2">
        <Eyebrow>Dönüşüm</Eyebrow>
        <Heading className="text-3xl">Form Galerim</Heading>
      </View>
      <Placeholder title="Aylık form fotoğrafları yakında">
        Fotoğraflarınızı güvenle yükleyip iki ayı yan yana karşılaştırabileceksiniz. Fotoğraflarınız asla
        herkese açık paylaşılmaz.
      </Placeholder>
    </Screen>
  );
}
