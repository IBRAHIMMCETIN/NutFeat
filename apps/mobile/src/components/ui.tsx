import type { ReactNode } from "react";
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
    <SafeAreaView className="flex-1 bg-bg-canvas" edges={["top"]}>
      {scroll ? <ScrollView showsVerticalScrollIndicator={false}>{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-3xl border border-border-soft bg-bg-surface p-5 ${className}`}>{children}</View>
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
      onPress={onPress}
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
        className="rounded-2xl border border-border-soft bg-white/80 px-4 py-3.5 font-sans text-base text-text-primary"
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
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Text className="font-sans-medium text-xs text-text-primary">{label}</Text>
        <Text className="font-sans text-xs text-text-secondary">
          {Math.round(value)}g / {Math.round(target)}g
        </Text>
      </View>
      <View className="h-1.5 overflow-hidden rounded-full bg-bg-elevated">
        <View className="h-full rounded-full bg-accent-gold" style={{ width: `${pct}%` }} />
      </View>
    </View>
  );
}

export function Placeholder({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="items-center gap-2 py-10">
      <Text className="font-serif text-xl text-text-primary">{title}</Text>
      <Text className="text-center font-sans text-sm leading-5 text-text-secondary">{children}</Text>
    </Card>
  );
}
