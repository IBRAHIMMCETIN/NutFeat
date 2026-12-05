import { View } from "react-native";
import { Eyebrow, Heading, Placeholder, Screen } from "../../components/ui";

export default function MeasurementsScreen() {
  return (
    <Screen>
      <View className="gap-1 pt-2">
        <Eyebrow>Gelişim</Eyebrow>
        <Heading className="text-3xl">Ölçümlerim</Heading>
      </View>
      <Placeholder title="Tanita grafikleri yakında">
        Kilo, kas kütlesi ve yağ oranı ölçümleriniz diyetisyeniniz tarafından girildiğinde değişim
        grafikleriyle burada görünecek.
      </Placeholder>
    </Screen>
  );
}
