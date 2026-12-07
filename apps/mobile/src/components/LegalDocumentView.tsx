import type { LegalDocument } from "@nutfeat/shared";
import { Text, View } from "react-native";

/** KVKK yasal metninin tam hali (packages/shared tek kaynak). */
export function LegalDocumentView({ doc }: { doc: LegalDocument }) {
  return (
    <View className="gap-4">
      <Text className="font-sans text-xs text-text-secondary">Metin sürümü: {doc.version}</Text>
      {doc.sections.map((s) => (
        <View key={s.heading} className="gap-2">
          <Text className="font-sans-semibold text-sm text-text-primary">{s.heading}</Text>
          {(s.paragraphs ?? []).map((p) => (
            <Text key={p} className="font-sans text-sm leading-5 text-text-secondary">
              {p}
            </Text>
          ))}
          {(s.items ?? []).map((i) => (
            <View key={i} className="flex-row gap-2 pl-1">
              <Text className="font-sans text-sm leading-5 text-accent-gold-dark">•</Text>
              <Text className="flex-1 font-sans text-sm leading-5 text-text-secondary">{i}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
