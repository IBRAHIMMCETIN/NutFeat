import { Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";

const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

/** Hafif çizgi grafik (react-native-svg): ölçüm trendi, altın çizgi + noktalar, min/max etiketleri. */
export function TrendChart({
  points,
  unit,
  height = 150,
  width = 320,
}: {
  points: { label: string; value: number }[];
  unit: string;
  height?: number;
  width?: number;
}) {
  if (points.length < 2) {
    return (
      <View className="h-24 items-center justify-center">
        <Text className="font-sans text-xs text-text-secondary">Grafik için en az iki ölçüm gerekiyor.</Text>
      </View>
    );
  }
  const pad = { top: 14, bottom: 22, left: 8, right: 8 };
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => pad.left + (i * (width - pad.left - pad.right)) / (points.length - 1);
  const y = (v: number) => pad.top + (1 - (v - min) / span) * (height - pad.top - pad.bottom);
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join(" ");
  const first = points[0]!;
  const last = points[points.length - 1]!;
  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.5, 1].map((t) => (
          <Line
            key={t}
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + t * (height - pad.top - pad.bottom)}
            y2={pad.top + t * (height - pad.top - pad.bottom)}
            stroke="#EAE0D2"
            strokeWidth={1}
          />
        ))}
        <Path
          d={d}
          stroke="#9C7A47"
          strokeWidth={2.5}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => (
          <Circle key={i} cx={x(i)} cy={y(p.value)} r={3.5} fill="#FDFBF7" stroke="#9C7A47" strokeWidth={2} />
        ))}
      </Svg>
      <View className="flex-row justify-between px-1">
        <Text className="font-sans text-[11px] text-text-secondary">{first.label}</Text>
        <Text className="font-sans text-[11px] tabular-nums text-text-secondary">
          min {nf1.format(min)} · max {nf1.format(max)} {unit}
        </Text>
        <Text className="font-sans text-[11px] text-text-secondary">{last.label}</Text>
      </View>
    </View>
  );
}
