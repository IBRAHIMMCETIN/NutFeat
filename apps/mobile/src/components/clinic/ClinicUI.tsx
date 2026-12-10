import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { clinicButtonColors, consentButtonColors } from "../../lib/consent-colors";
import { tapHaptic } from "../../lib/haptics";

/** Klinik Modu "Soft & Luxury" paleti: kum zemin, kırık beyaz kart, 16 px köşe, ince kum çerçeve. */
export const clinic = {
  bg: "#FAF4EC",
  card: "#FDFBF7",
  border: "rgba(140, 109, 70, 0.16)",
  gold: "#B89356",
  goldDark: "#9C7A47",
  text: "#2B241E",
  muted: "#6B6056",
  track: "#EFE8DC",
  success: "#7A9178",
  warning: "#C99A5B",
  danger: "#B86B63",
} as const;

export const cs = StyleSheet.create({
  card: {
    backgroundColor: clinic.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: clinic.border,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 12,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  input: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: clinic.border,
    backgroundColor: clinic.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: "PlusJakartaSans_400Regular",
    fontSize: 15,
    color: clinic.text,
  },
});

type IconName = ComponentProps<typeof Feather>["name"];

/** Klinik Modu ekran iskeleti: kum zemin, ferah iç boşluk, isteğe bağlı aşağı çekip yenileme. */
export function ClinicScreen({
  children,
  refreshing,
  onRefresh,
  header,
  scroll = true,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  header?: ReactNode;
  scroll?: boolean;
}) {
  const body = (
    <View style={{ gap: 16, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 }}>{children}</View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: clinic.bg }} edges={["top"]}>
      {header}
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={clinic.gold} />
            ) : undefined
          }
        >
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/** Üst başlık: eyebrow + serif başlık, isteğe bağlı geri düğmesi ve sağ aksiyon. */
export function ClinicHeader({
  eyebrow,
  title,
  back,
  right,
}: {
  eyebrow?: string;
  title: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const router = useRouter();
  return (
    <View style={[cs.row, { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 }]}>
      {back && (
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Geri"
          hitSlop={10}
          style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -10 }}
        >
          <Feather name="chevron-left" size={26} color={clinic.text} />
        </Pressable>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Text className="font-serif text-text-primary" style={{ fontSize: 26 }} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <Text
      className="font-sans-semibold uppercase text-accent-gold-dark"
      style={{ fontSize: 11, letterSpacing: 2 }}
    >
      {children}
    </Text>
  );
}

export function ClinicCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[cs.card, style]}>{children}</View>;
}

/** Kart içi bölüm başlığı (serif) + isteğe bağlı sağ aksiyon. */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={[cs.row, { justifyContent: "space-between" }]}>
      <Text className="font-serif text-text-primary" style={{ fontSize: 19, flexShrink: 1 }}>
        {children}
      </Text>
      {action}
    </View>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <Text className="font-sans text-text-secondary" style={{ fontSize: 13, lineHeight: 19 }}>
        {children}
      </Text>
    </View>
  );
}

/** En az 44 px dokunma hedefli düğme (birincil altın / ikincil çerçeveli / tehlike). */
export function ClinicButton({
  title,
  onPress,
  icon,
  variant = "primary",
  loading,
  disabled,
  compact,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
}) {
  const [pressed, setPressed] = useState(false);
  const inactive = !!disabled || !!loading;
  const palette = clinicButtonColors[variant];
  // Gönderim sırasında da pasif (kum) palet: spinner ve yazı okunur kalır.
  const c = inactive ? palette.inactive : pressed ? palette.pressed : palette.active;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      disabled={inactive}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      hitSlop={4}
      // Statik stil nesnesi: NativeWind Pressable'ın stil fonksiyonunu düşürebiliyor; o zaman
      // birincil düğme dolgusuz kalıp beyaz-üzeri-beyaz görünmez oluyordu.
      style={{
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        borderRadius: 16,
        paddingHorizontal: compact ? 14 : 18,
        paddingVertical: compact ? 10 : 12,
        backgroundColor: c.bg,
        borderWidth: 1,
        borderColor: c.border,
      }}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <>
          {icon && <Feather name={icon} size={16} color={c.fg} />}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={{ color: c.fg, fontSize: 14, fontFamily: "PlusJakartaSans_600SemiBold", flexShrink: 1 }}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/**
 * Yüksek kontrastlı onay düğmesi: aktifken koyu bronz dolgu + krem yazı, pasifken (onay kutusu
 * işaretlenmemişken) açık kum dolgu + koyu taupe yazı + ince çerçeve. Stil, NativeWind'in
 * Pressable stil fonksiyonunu düşürme riskine karşı statik nesneyle verilir.
 */
export function ConsentButton({
  title,
  onPress,
  disabled,
  loading,
  icon = "shield",
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
}) {
  const [pressed, setPressed] = useState(false);
  const inactive = !!disabled;
  const c = inactive
    ? consentButtonColors.inactive
    : pressed || loading
      ? consentButtonColors.pressed
      : consentButtonColors.active;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive || !!loading, busy: !!loading }}
      disabled={inactive || loading}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      style={{
        minHeight: 48,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.bg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 20,
        paddingVertical: 12,
      }}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <>
          <Feather name={icon} size={17} color={c.fg} />
          <Text style={{ color: c.fg, fontSize: 15, fontFamily: "PlusJakartaSans_600SemiBold" }}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/** Seçilebilir hap (filtre / sekme / tür seçimi), 44 px yüksekliğinde dokunma alanı. */
export function Chip({
  label,
  active,
  onPress,
  badge,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      hitSlop={{ top: 6, bottom: 6 }}
      style={{
        minHeight: 36,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderRadius: 999,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: active ? clinic.goldDark : clinic.border,
        backgroundColor: active ? clinic.goldDark : clinic.card,
      }}
    >
      <Text className="font-sans-medium" style={{ fontSize: 13, color: active ? "#FFFFFF" : clinic.muted }}>
        {label}
      </Text>
      {!!badge && (
        <View
          style={{
            minWidth: 18,
            borderRadius: 9,
            paddingHorizontal: 5,
            backgroundColor: active ? "#FFFFFF" : clinic.danger,
          }}
        >
          <Text
            className="font-sans-semibold"
            style={{
              fontSize: 10,
              lineHeight: 18,
              textAlign: "center",
              color: active ? clinic.goldDark : "#FFF",
            }}
          >
            {badge > 99 ? "99+" : badge}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function ClinicField({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 12 }}>
        {label}
      </Text>
      <TextInput placeholderTextColor="#6B605680" accessibilityLabel={label} style={cs.input} {...props} />
    </View>
  );
}

/** İnce ilerleme çubuğu + etiket/değer satırı (su/adım/uyku). */
export function MiniProgress({
  icon,
  label,
  value,
  pct,
}: {
  icon: IconName;
  label: string;
  value: string;
  pct: number;
}) {
  const done = pct >= 100;
  return (
    <View style={{ flex: 1, gap: 6 }} accessibilityLabel={`${label}: ${value}, yüzde ${pct}`}>
      <View style={[cs.row, { gap: 5 }]}>
        <Feather name={icon} size={12} color={clinic.goldDark} />
        <Text className="font-sans-medium text-text-secondary" style={{ fontSize: 11 }} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text className="font-sans-semibold text-text-primary" style={{ fontSize: 13 }} numberOfLines={1}>
        {value}
      </Text>
      <View style={{ height: 5, borderRadius: 999, backgroundColor: clinic.track, overflow: "hidden" }}>
        <View
          style={{
            height: 5,
            width: `${pct}%`,
            borderRadius: 999,
            backgroundColor: done ? clinic.success : clinic.gold,
          }}
        />
      </View>
    </View>
  );
}

/** Durum hapı (renk tonlu, okunaklı küçük etiket). */
export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warning" | "danger";
}) {
  const color =
    tone === "success"
      ? clinic.success
      : tone === "warning"
        ? clinic.warning
        : tone === "danger"
          ? clinic.danger
          : clinic.muted;
  return (
    <View
      style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: `${color}1A` }}
    >
      <Text className="font-sans-semibold" style={{ fontSize: 11, color }}>
        {label}
      </Text>
    </View>
  );
}

export function EmptyBlock({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
}) {
  return (
    <ClinicCard style={{ alignItems: "center", paddingVertical: 28 }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: clinic.track,
        }}
      >
        <Feather name={icon} size={20} color={clinic.goldDark} />
      </View>
      <Text className="font-serif text-text-primary" style={{ fontSize: 18, textAlign: "center" }}>
        {title}
      </Text>
      {children && (
        <Text
          className="font-sans text-text-secondary"
          style={{ fontSize: 13, textAlign: "center", lineHeight: 19 }}
        >
          {children}
        </Text>
      )}
    </ClinicCard>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <View
      style={{
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: "rgba(184,107,99,0.1)",
      }}
    >
      <Text className="font-sans" style={{ fontSize: 13, color: clinic.danger }}>
        {error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu."}
      </Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ paddingVertical: 32 }}>
      <ActivityIndicator color={clinic.gold} />
    </View>
  );
}
