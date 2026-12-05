import { useEffect, type ReactNode } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { tapHaptic } from "../lib/haptics";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const content = <View className="gap-5 px-5 pb-10 pt-4">{children}</View>;
  return (
    <SafeAreaView className="flex-1 bg-ivory" edges={["top"]}>
      {scroll ? <ScrollView showsVerticalScrollIndicator={false}>{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-3xl border border-hairline bg-offwhite p-5 ${className}`}>{children}</View>
  );
}

export function Heading({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`font-serif text-2xl text-text-primary ${className}`}>{children}</Text>;
}

export function Body({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`font-sans text-sm text-text-secondary ${className}`}>{children}</Text>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <Text className="font-sans-semibold text-[11px] uppercase tracking-[2px] text-accent-gold-dark">
      {children}
    </Text>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      disabled={inactive}
      className={`items-center rounded-2xl px-5 py-4 ${inactive ? "bg-accent-gold-dark/60" : "bg-accent-gold-dark active:opacity-80"}`}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text className="font-sans-semibold text-base text-white">{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View className="gap-1.5">
      <Text className="font-sans-medium text-xs text-text-secondary">{label}</Text>
      <TextInput
        placeholderTextColor="#6B605680"
        className="rounded-2xl border border-hairline bg-offwhite px-4 py-3.5 font-sans text-base text-text-primary"
        {...props}
      />
    </View>
  );
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <Text className="rounded-xl bg-status-danger/10 px-3 py-2 font-sans text-sm text-status-danger">
      {error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu."}
    </Text>
  );
}

/** İnce makro ilerleme çubuğu (Protein / Karbonhidrat / Yağ). */
export function MacroBar({ label, value, target }: { label: string; value: number; target: number }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  const width = useSharedValue(0);
  useEffect(() => {
    width.value = withSpring(pct, { damping: 15, stiffness: 110 });
  }, [pct, width]);
  const barStyle = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Text className="font-sans-medium text-xs text-text-primary">{label}</Text>
        <Text className="font-sans text-xs tabular-nums text-text-secondary">
          {fmt1(value)} g / {fmt1(target)} g
        </Text>
      </View>
      <View className="h-1.5 overflow-hidden rounded-full bg-champagne">
        <Animated.View className="h-full rounded-full bg-champagne-gold" style={barStyle} />
      </View>
    </View>
  );
}

const nf1 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmt1 = (n: number) => nf1.format(n);

export function Placeholder({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="items-center gap-2 py-10">
      <Text className="font-serif text-xl text-text-primary">{title}</Text>
      <Text className="text-center font-sans text-sm leading-5 text-text-secondary">{children}</Text>
    </Card>
  );
}
