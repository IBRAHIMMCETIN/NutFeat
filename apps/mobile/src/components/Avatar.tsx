import { useState } from "react";
import { Image, Text, View } from "react-native";

const SIZES = { sm: 36, md: 48, lg: 64, xl: 96 } as const;

/** Profil fotoğrafı varsa görsel, yoksa (veya yüklenemezse) baş harf rozeti. */
export function Avatar({
  name,
  uri,
  size = "md",
}: {
  name: string;
  uri?: string | null;
  size?: keyof typeof SIZES;
}) {
  const [failed, setFailed] = useState(false);
  const px = SIZES[size];
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        onError={() => setFailed(true)}
        style={{ width: px, height: px, borderRadius: px / 2, borderWidth: 1, borderColor: "#E5DCCB" }}
      />
    );
  }
  return (
    <View
      style={{ width: px, height: px, borderRadius: px / 2 }}
      className="items-center justify-center border border-hairline bg-champagne"
    >
      <Text className="font-serif text-champagne-gold" style={{ fontSize: px * 0.38 }}>
        {letters || "N"}
      </Text>
    </View>
  );
}
