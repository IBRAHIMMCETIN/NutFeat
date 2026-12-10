import { Feather } from "@expo/vector-icons";
import { MEAL_TYPE_LABELS_TR } from "@nutfeat/shared";
import { useRouter } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";
import { DietitianComment, ReviewBadge } from "../../components/Review";
import { GalleryTileSkeleton } from "../../components/Skeleton";
import { Body, Card, ErrorText, Eyebrow, Heading, Placeholder, Screen } from "../../components/ui";
import { useMealHistory } from "../../lib/queries";
import { ClientTopBar } from "../../components/ProfileAvatarButton";

function dateLabel(iso: string) {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" }).format(
    new Date(`${iso}T12:00:00`),
  );
}

/** Öğün galerisi: yüklenen tabak fotoğrafları ve diyetisyen onay/yorum rozetleri (son 30 gün). */
export default function GalleryScreen() {
  const history = useMealHistory();
  const meals = history.data?.items ?? [];
  const router = useRouter();

  return (
    <Screen>
      <ClientTopBar />
      <View className="gap-1 pt-2">
        <Eyebrow>Galeri</Eyebrow>
        <Heading className="text-3xl">Öğün Fotoğraflarım</Heading>
        <Body>
          Son 30 gün · fotoğraflar yalnızca siz ve diyetisyeniniz için 15 dk geçerli bağlantıyla açılır.
        </Body>
      </View>
      <Pressable onPress={() => router.push("/progress-photos")} accessibilityRole="button">
        <Card className="flex-row items-center gap-4 p-4">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-champagne">
            <Feather name="user" size={20} color="#8C6D46" />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="font-serif text-base text-text-primary">Vücut Gelişim Fotoğrafları</Text>
            <Body className="text-xs">Önden · Yandan · Arkadan, önce / sonra karşılaştırma</Body>
          </View>
          <Feather name="lock" size={14} color="#8C6D46" />
          <Feather name="chevron-right" size={18} color="#6B6056" />
        </Card>
      </Pressable>
      <ErrorText error={history.error} />
      {history.isLoading && (
        <View className="flex-row flex-wrap justify-between gap-y-4">
          {[0, 1, 2, 3].map((i) => (
            <GalleryTileSkeleton key={i} />
          ))}
        </View>
      )}
      {!history.isLoading && meals.length === 0 && (
        <Placeholder title="Henüz öğün kaydı yok">
          Öğünler sekmesinden tabağınızın fotoğrafını çekip besinlerinizi eklediğinizde burada görünecek.
        </Placeholder>
      )}
      {meals.map((m) => (
        <Card key={m.mealId} className="gap-3 p-4">
          <View className="flex-row gap-3">
            {m.photoUrl ? (
              <Image source={{ uri: m.photoUrl }} className="h-24 w-24 rounded-2xl" resizeMode="cover" />
            ) : (
              <View className="h-24 w-24 items-center justify-center rounded-2xl bg-champagne">
                <Feather name="image" size={22} color="#B89356" />
              </View>
            )}
            <View className="flex-1 gap-1.5">
              <Text className="font-serif text-base tabular-nums text-text-primary">
                {MEAL_TYPE_LABELS_TR[m.mealType]} · {m.totals.kcal} kcal
              </Text>
              <Text className="font-sans text-[11px] text-text-secondary">{dateLabel(m.date)}</Text>
              <ReviewBadge status={m.reviewStatus} />
            </View>
          </View>
          <Text className="font-sans text-xs text-text-secondary">
            {m.items.map((i) => i.name).join(", ")}
          </Text>
          {m.dietitianComment && <DietitianComment comment={m.dietitianComment} status={m.reviewStatus} />}
        </Card>
      ))}
    </Screen>
  );
}
