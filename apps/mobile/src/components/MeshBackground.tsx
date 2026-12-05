import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

function Glow({ color, size, opacity }: { color: string; size: number; opacity: number }) {
  const id = `g${color.replace("#", "")}`;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

/** Çok yavaş hareket eden sıcak fildişi / şampanya mesh gradient ışıltısı (arka plan). */
export function MeshBackground() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 14000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t]);

  const a = useAnimatedStyle(() => ({
    transform: [
      { translateX: -60 + t.value * 80 },
      { translateY: -40 + t.value * 50 },
      { scale: 1 + t.value * 0.12 },
    ],
  }));
  const b = useAnimatedStyle(() => ({
    transform: [
      { translateX: 40 - t.value * 70 },
      { translateY: 120 - t.value * 60 },
      { scale: 1.1 - t.value * 0.1 },
    ],
  }));
  const c = useAnimatedStyle(() => ({
    transform: [{ translateX: -20 + t.value * 40 }, { translateY: 380 + t.value * 40 }],
  }));

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: "#F8F4ED", overflow: "hidden" }]}
    >
      <Animated.View style={[styles.blob, { left: -80, top: -60 }, a]}>
        <Glow color="#B89356" size={420} opacity={0.28} />
      </Animated.View>
      <Animated.View style={[styles.blob, { right: -140, top: 40 }, b]}>
        <Glow color="#EFE8DC" size={460} opacity={0.95} />
      </Animated.View>
      <Animated.View style={[styles.blob, { left: -60 }, c]}>
        <Glow color="#E3CFA8" size={380} opacity={0.35} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({ blob: { position: "absolute" } });
