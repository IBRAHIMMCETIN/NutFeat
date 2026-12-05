import { Feather } from "@expo/vector-icons";
import { MEAL_TYPE_LABELS_TR } from "@nutfeat/shared";
import { Image, Text, View } from "react-native";
import { GalleryTileSkeleton } from "../../components/Skeleton";
import { Body, Card, ErrorText, Eyebrow, Heading, Placeholder, Screen } from "../../components/ui";
import { useMealHistory } from "../../lib/queries";

function dateLabel(iso: string) {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" }).format(
    new Date(`${iso}T12:00:00`),
  );
}

/** Öğün galerisi: yüklenen tabak fotoğrafları ve diyetisyen onay/yorum rozetleri (son 30 gün). */
export default function GalleryScreen() {
  const history = useMealHistory();
  const meals = history.data?.items ?? [];

  return (
    <Screen>
      <View className="gap-1 pt-2">
        <Eyebrow>Galeri</Eyebrow>
        <Heading className="text-3xl">Öğün Fotoğraflarım</Heading>
        <Body>
          Son 30 gün · fotoğraflar yalnızca siz ve diyetisyeniniz için 15 dk geçerli bağlantıyla açılır.
        </Body>
      </View>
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
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {meals.map((m) => {
          const reviewed = m.reviewStatus === "REVIEWED";
          return (
            <Card key={m.mealId} className="w-[48%] gap-2 p-3">
              {m.photoUrl ? (
                <Image
                  source={{ uri: m.photoUrl }}
                  className="aspect-square w-full rounded-2xl"
                  resizeMode="cover"
                />
              ) : (
                <View className="aspect-square w-full items-center justify-center rounded-2xl bg-bg-elevated">
                  <Feather name="image" size={22} color="#C5A87C" />
                </View>
              )}
              <View
                className={`flex-row items-center gap-1 self-start rounded-full px-2 py-0.5 ${reviewed ? "bg-status-success/15" : "bg-status-warning/15"}`}
              >
                <Feather
                  name={reviewed ? "check" : "clock"}
                  size={11}
                  color={reviewed ? "#7A9178" : "#C99A5B"}
                />
                <Text
                  className={`font-sans-semibold text-[10px] ${reviewed ? "text-status-success" : "text-status-warning"}`}
                >
                  {reviewed ? "Onaylandı" : "İnceleniyor"}
                </Text>
              </View>
              <Text className="font-serif text-sm tabular-nums text-text-primary">
                {MEAL_TYPE_LABELS_TR[m.mealType]} · {m.totals.kcal} kcal
              </Text>
              <Text className="font-sans text-[11px] text-text-secondary">{dateLabel(m.date)}</Text>
              {m.dietitianComment && (
                <Text numberOfLines={3} className="font-sans text-[11px] italic text-text-secondary">
                  “{m.dietitianComment}”
                </Text>
              )}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
