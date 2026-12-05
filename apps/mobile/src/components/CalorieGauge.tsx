import { Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

const SIZE = 220;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const CX = SIZE / 2;
const CY = SIZE / 2;

/** Yarım daire yay yolu (soldan sağa, üstten). */
function arc(fraction: number): string {
  const f = Math.max(0, Math.min(1, fraction));
  const start = { x: CX - R, y: CY };
  const angle = Math.PI * (1 - f);
  const end = { x: CX + R * Math.cos(angle), y: CY - R * Math.sin(angle) };
  return `M ${start.x} ${start.y} A ${R} ${R} 0 0 1 ${end.x} ${end.y}`;
}

/** Günlük kalori halkası (altın/şampanya yarım daire, büyük serif rakam). */
export function CalorieGauge({ consumed, target }: { consumed: number; target: number }) {
  const fraction = target > 0 ? consumed / target : 0;
  return (
    <View className="items-center">
      <Svg width={SIZE} height={SIZE / 2 + STROKE} accessibilityLabel={`${consumed} / ${target} kcal`}>
        <Defs>
          <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#E3CFA8" />
            <Stop offset="1" stopColor="#C5A87C" />
          </LinearGradient>
        </Defs>
        <Path d={arc(1)} stroke="#F4EDE2" strokeWidth={STROKE} strokeLinecap="round" fill="none" />
        {fraction > 0 && (
          <Path
            d={arc(fraction)}
            stroke="url(#gold)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
          />
        )}
      </Svg>
      <View className="-mt-16 items-center">
        <Text className="font-serif text-5xl text-text-primary">{Math.round(consumed)}</Text>
        <Text className="font-sans text-xs text-text-secondary">/ {Math.round(target)} kcal</Text>
      </View>
    </View>
  );
}
