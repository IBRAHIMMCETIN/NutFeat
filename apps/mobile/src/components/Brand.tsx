import { Image, Text, View, type ImageStyle, type StyleProp } from "react-native";
// Resmi NutFeat marka görselleri (kaynak: assets/brand/nutfeat-logo-source.jpg).
import LOGO_FULL from "../../assets/brand/logo-full.png";
import LOGO_MARK from "../../assets/brand/logo-mark.png";

/** Tam logo (siluet + mezura + NutFeat + slogan), şeffaf zemin. Oran ≈ 1.03 : 1. */
export function BrandLogo({ width = 200, style }: { width?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={LOGO_FULL}
      accessibilityRole="image"
      accessibilityLabel="NutFeat — Beslenme, Dönüşüm & Başarı"
      resizeMode="contain"
      style={[{ width, height: Math.round(width / 1.028) }, style]}
    />
  );
}

/** Kare amblem (yalnızca siluet + mezura), şeffaf zemin. */
export function BrandMark({ size = 32, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={LOGO_MARK}
      accessibilityRole="image"
      accessibilityLabel="NutFeat"
      resizeMode="contain"
      style={[{ width: size, height: size }, style]}
    />
  );
}

/** Ekran başlıkları için kompakt kilit: amblem + "NutFeat" yazısı. */
export function BrandBar({ size = 30 }: { size?: number }) {
  return (
    <View className="flex-row items-center gap-1.5" accessible accessibilityLabel="NutFeat">
      <BrandMark size={size} />
      <Text className="font-serif text-lg">
        <Text className="text-accent-gold">Nut</Text>
        <Text className="text-accent-gold-dark">Feat</Text>
      </Text>
    </View>
  );
}
