import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { useAnimatedProps, useSharedValue, withSpring } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

const SIZE = 220;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const CX = SIZE / 2;
const CY = SIZE / 2;

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Yarım daire yay yolu (soldan sağa, üstten). */
function arc(fraction: number): string {
  "worklet";
  const f = Math.max(0.0001, Math.min(1, fraction));
  const angle = Math.PI * (1 - f);
  const ex = CX + R * Math.cos(angle);
  const ey = CY - R * Math.sin(angle);
  return `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${ex} ${ey}`;
}

/** Günlük kalori halkası: altın yay, değer değiştikçe yumuşak yay fiziğiyle (spring) dolar. */
export function CalorieGauge({ consumed, target }: { consumed: number; target: number }) {
  const progress = useSharedValue(0);
  const fraction = target > 0 ? consumed / target : 0;

  useEffect(() => {
    progress.value = withSpring(Math.min(1, fraction), { damping: 16, stiffness: 90, mass: 0.9 });
  }, [fraction, progress]);

  const animatedProps = useAnimatedProps(() => ({
    d: arc(progress.value),
    strokeOpacity: progress.value > 0.002 ? 1 : 0,
  }));

  return (
    <View className="items-center">
      <Svg width={SIZE} height={SIZE / 2 + STROKE} accessibilityLabel={`${consumed} / ${target} kcal`}>
        <Defs>
          <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#E3CFA8" />
            <Stop offset="1" stopColor="#B89356" />
          </LinearGradient>
        </Defs>
        <Path d={arc(1)} stroke="#EFE8DC" strokeWidth={STROKE} strokeLinecap="round" fill="none" />
        <AnimatedPath
          animatedProps={animatedProps}
          stroke="url(#gold)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <View className="-mt-16 items-center">
        <Text className="font-serif text-5xl tabular-nums text-text-primary">{Math.round(consumed)}</Text>
        <Text className="font-sans text-xs tabular-nums text-text-secondary">
          / {Math.round(target)} kcal
        </Text>
      </View>
    </View>
  );
}
