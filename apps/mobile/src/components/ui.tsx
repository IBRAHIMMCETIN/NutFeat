import { type ReactNode, type Ref } from "react";
import { tapHaptic } from "../lib/haptics";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  scroll?: boolean;
  /** Verilirse aşağı çekerek yenileme (pull-to-refresh) etkinleşir. */
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const content = <View className="gap-5 px-5 pb-10 pt-4">{children}</View>;
  return (
    <SafeAreaView className="flex-1 bg-ivory" edges={["top"]}>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={!!refreshing}
                onRefresh={onRefresh}
                tintColor="#B89356"
                colors={["#9C7A47"]}
              />
            ) : undefined
          }
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

/**
 * Soft & Luxury liste öğesi stilleri: kart içindeki satırlar ayrı, yumuşak köşeli,
 * ince kum tonlu çerçeveli kutular olarak çizilir; metinler ikon ve sağ kontrolden 12 px uzak durur.
 */
export const softList = StyleSheet.create({
  /** Öğe kutularını taşıyan sütun (kutular arası 10 px). */
  stack: { gap: 10 },
  /** Bildirim / sağlık / gizlilik satırı: ikon · metin · switch/ok. */
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(140, 109, 70, 0.16)",
    backgroundColor: "#FDFBF7",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  /** Kalıcı silme gibi geri alınamaz aksiyonlar için pastel gül kurusu varyant. */
  danger: {
    borderColor: "rgba(185, 74, 72, 0.22)",
    backgroundColor: "rgba(185, 74, 72, 0.05)",
  },
  /** Başlık + açıklama sütunu: kalan genişliği alır, satırlar arası 4 px. */
  text: { flex: 1, gap: 4 },
  /** Ölçüm geçmişi kaydı: daha ferah iç boşluk, bölümler arası 12 px. */
  record: {
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(140, 109, 70, 0.16)",
    backgroundColor: "#FDFBF7",
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
});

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

export function Field({
  label,
  ref,
  ...props
}: TextInputProps & { label: string; ref?: Ref<TextInputInstance> }) {
  return (
    <View className="gap-1.5">
      <Text className="font-sans-medium text-xs text-text-secondary">{label}</Text>
      <TextInput
        ref={ref}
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

/** Yüzdeyi 0–100 aralığında tam sayıya sabitler (hedef 0 ise 0). */
export function progressPct(current: number, target: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(target) || target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((current / target) * 100)));
}

/**
 * Track/fill ilerleme çubuğu. NativeWind className + Reanimated yüzde genişliği bazı
 * platformlarda (özellikle Expo Web) dolguyu 0 genişlikte bırakıyordu; burada yalnızca
 * düz style değerleri kullanılır, böylece iOS/Android/Web'de aynı şekilde dolar.
 */
export function ProgressBar({
  current,
  target,
  height = 8,
  accessibilityLabel,
}: {
  current: number;
  target: number;
  height?: number;
  accessibilityLabel?: string;
}) {
  const pct = progressPct(current, target);
  const done = target > 0 && current >= target;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={{ height, width: "100%", borderRadius: 999, overflow: "hidden", backgroundColor: "#EFE8DC" }}
    >
      <View
        style={{
          height,
          width: `${pct}%`,
          borderRadius: 999,
          backgroundColor: done ? "#7A9178" : "#B89356",
        }}
      />
    </View>
  );
}

/** İnce makro ilerleme çubuğu (Protein / Karbonhidrat / Yağ). */
export function MacroBar({ label, value, target }: { label: string; value: number; target: number }) {
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Text className="font-sans-medium text-xs text-text-primary">{label}</Text>
        <Text className="font-sans text-xs tabular-nums text-text-secondary">
          {fmt1(value)} g / {fmt1(target)} g
        </Text>
      </View>
      <ProgressBar current={value} target={target} height={6} accessibilityLabel={label} />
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
