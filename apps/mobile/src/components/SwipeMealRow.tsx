import { Feather } from "@expo/vector-icons";
import { useRef, type ReactNode } from "react";
import { Text, View } from "react-native";
import ReanimatedSwipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { tapHaptic } from "../lib/haptics";

/**
 * Sağa kaydırarak "Plana Uygun Tükettim" hızlı onayı. Kaydırma eşiği aşılınca `onConfirm` çağrılır,
 * kart yay animasyonuyla yerine döner.
 */
export function SwipeMealRow({
  children,
  onConfirm,
  enabled = true,
}: {
  children: ReactNode;
  onConfirm: () => void;
  enabled?: boolean;
}) {
  const ref = useRef<SwipeableMethods>(null);
  return (
    <ReanimatedSwipeable
      ref={ref}
      enabled={enabled}
      friction={1.6}
      leftThreshold={72}
      overshootLeft={false}
      onSwipeableWillOpen={() => tapHaptic()}
      onSwipeableOpen={() => {
        onConfirm();
        requestAnimationFrame(() => ref.current?.close());
      }}
      renderLeftActions={() => (
        <View className="mr-2 flex-1 flex-row items-center gap-2 rounded-2xl bg-champagne-gold px-4">
          <Feather name="check-circle" size={18} color="#FFFDF9" />
          <Text className="font-sans-semibold text-sm text-offwhite">Plana Uygun Tükettim</Text>
        </View>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}
