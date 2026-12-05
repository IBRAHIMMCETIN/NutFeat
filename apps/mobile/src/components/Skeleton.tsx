import { useEffect } from "react";
import { View, type DimensionValue } from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Card } from "./ui";

/** Şampanya-krem shimmer bloğu (#EFE8DC ↔ #F8F4ED); spinner yerine içeriğin şeklini alır. */
export function Shimmer({
  width = "100%",
  height = 14,
  radius = 10,
  className = "",
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
  className?: string;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [t]);
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(t.value, [0, 1], ["#EFE8DC", "#F8F4ED"]),
  }));
  return <Animated.View className={className} style={[{ width, height, borderRadius: radius }, style]} />;
}

/** Ana sayfa kalori kartı iskeleti. */
export function GaugeCardSkeleton() {
  return (
    <Card className="items-center gap-5">
      <View className="w-full">
        <Shimmer width="55%" height={18} />
      </View>
      <Shimmer width={220} height={110} radius={110} />
      <View className="w-full gap-3">
        {[0, 1, 2].map((i) => (
          <View key={i} className="gap-1.5">
            <Shimmer width="35%" height={10} />
            <Shimmer height={6} radius={3} />
          </View>
        ))}
      </View>
    </Card>
  );
}

/** Öğün satırı / öğün kartı iskeleti. */
export function MealRowSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Card className="gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <View
          key={i}
          className="flex-row items-center gap-3 rounded-2xl border border-hairline bg-ivory px-4 py-3"
        >
          <Shimmer width={44} height={14} />
          <View className="flex-1 gap-1.5">
            <Shimmer width="50%" height={14} />
            <Shimmer width="30%" height={10} />
          </View>
          <Shimmer width={20} height={20} radius={10} />
        </View>
      ))}
    </Card>
  );
}

export function GalleryTileSkeleton() {
  return (
    <Card className="w-[48%] gap-2 p-3">
      <Shimmer height={140} radius={16} />
      <Shimmer width="45%" height={12} />
      <Shimmer width="70%" height={12} />
    </Card>
  );
}
