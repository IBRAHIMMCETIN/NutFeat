import { Feather } from "@expo/vector-icons";
import type { ReviewStatus } from "@nutfeat/shared";
import { Text, View } from "react-native";

/** İnceleme rozeti: Onaylandı (adaçayı), İnceleniyor (kehribar), Diyetisyen Uyarısı (terracotta). */
export function ReviewBadge({ status, compact = false }: { status: ReviewStatus; compact?: boolean }) {
  const style =
    status === "REVIEWED"
      ? {
          icon: "check" as const,
          color: "#7A9178",
          box: "bg-status-success/15",
          text: "text-status-success",
          label: "Onaylandı",
        }
      : status === "NEEDS_REVISION"
        ? {
            icon: "alert-triangle" as const,
            color: "#B86B63",
            box: "bg-status-danger/10 border border-status-danger/30",
            text: "text-status-danger",
            label: compact ? "Diyetisyen Uyarısı" : "Diyetisyen Uyarısı · Plana Uygun Değil",
          }
        : {
            icon: "clock" as const,
            color: "#C99A5B",
            box: "bg-status-warning/15",
            text: "text-status-warning",
            label: "İnceleniyor",
          };
  return (
    <View className={`flex-row items-center gap-1 self-start rounded-full px-2.5 py-1 ${style.box}`}>
      <Feather name={style.icon} size={12} color={style.color} />
      <Text className={`font-sans-semibold text-[11px] ${style.text}`}>{style.label}</Text>
    </View>
  );
}

/**
 * Diyetisyen yorumunun belirgin gösterimi: 15–16 px, koyu espresso metin, altın vurgulu kutu;
 * uyarıda kehribar/terracotta tonlu kenar.
 */
export function DietitianComment({ comment, status }: { comment: string; status: ReviewStatus }) {
  const warn = status === "NEEDS_REVISION";
  return (
    <View
      className={`gap-1.5 rounded-2xl border-l-4 px-4 py-3.5 ${warn ? "border-status-danger bg-status-danger/10" : "border-champagne-gold bg-champagne"}`}
    >
      <View className="flex-row items-center gap-1.5">
        <Feather
          name={warn ? "alert-triangle" : "message-circle"}
          size={14}
          color={warn ? "#B86B63" : "#B89356"}
        />
        <Text
          className={`font-sans-semibold text-xs uppercase tracking-[1px] ${warn ? "text-status-danger" : "text-champagne-gold"}`}
        >
          {warn ? "Diyetisyen Uyarısı" : "Diyetisyeninizin yorumu"}
        </Text>
      </View>
      <Text className="font-sans-medium text-[16px] leading-6 text-text-primary">{comment}</Text>
    </View>
  );
}
