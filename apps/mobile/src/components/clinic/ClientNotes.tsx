import { CLINICAL_NOTE_MAX_LENGTH } from "@nutfeat/shared";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useAuth } from "../../lib/auth";
import { successHaptic } from "../../lib/haptics";
import {
  ClinicButton,
  ClinicCard,
  EmptyBlock,
  ErrorNote,
  Loading,
  Muted,
  SectionTitle,
  clinic,
  cs,
} from "./ClinicUI";

const fmt = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Danışan detayı "Notlar": yalnızca diyetisyenin gördüğü klinik seans notları (en yeni üstte) + yeni not. */
export function ClientNotes({ clientId }: { clientId: string }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const notes = useInfiniteQuery({
    queryKey: ["clinic-notes", clientId],
    queryFn: ({ pageParam }) =>
      api.clinicalNotes(clientId, { limit: 20, ...(pageParam ? { cursor: pageParam } : {}) }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
  const items = useMemo(() => notes.data?.pages.flatMap((p) => p.items) ?? [], [notes.data]);
  const add = useMutation({
    mutationFn: () => api.createClinicalNote(clientId, { text: text.trim() }),
    onSuccess: () => {
      successHaptic();
      setText("");
      void qc.invalidateQueries({ queryKey: ["clinic-notes", clientId] });
    },
  });

  return (
    <View style={{ gap: 16 }}>
      <ClinicCard>
        <SectionTitle>Yeni Klinik Not</SectionTitle>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          maxLength={CLINICAL_NOTE_MAX_LENGTH}
          placeholder="Seans gözlemi, hedef güncellemesi, takip planı…"
          placeholderTextColor="#6B605680"
          accessibilityLabel="Klinik not"
          style={[cs.input, { minHeight: 110, textAlignVertical: "top" }]}
        />
        <ErrorNote error={add.error} />
        <ClinicButton
          title="Notu Kaydet"
          icon="edit-3"
          disabled={!text.trim()}
          loading={add.isPending}
          onPress={() => add.mutate()}
        />
        <Muted>
          Klinik notlar yalnızca sizin tarafınızdan görüntülenir; danışan uygulamasında gösterilmez.
        </Muted>
      </ClinicCard>
      {notes.isLoading && <Loading />}
      <ErrorNote error={notes.error} />
      {notes.isSuccess && items.length === 0 && (
        <EmptyBlock icon="file-text" title="Henüz klinik not yok">
          İlk seans notunuzu yukarıdan ekleyebilirsiniz.
        </EmptyBlock>
      )}
      {items.map((n) => (
        <ClinicCard key={n.id} style={{ gap: 8 }}>
          <Text className="font-sans-medium" style={{ fontSize: 12, color: clinic.goldDark }}>
            {fmt.format(new Date(n.createdAt))}
          </Text>
          <Text className="font-sans text-text-primary" style={{ fontSize: 14, lineHeight: 21 }}>
            {n.text}
          </Text>
        </ClinicCard>
      ))}
      {notes.hasNextPage && (
        <ClinicButton
          title="Daha eski notlar"
          variant="secondary"
          loading={notes.isFetchingNextPage}
          onPress={() => void notes.fetchNextPage()}
        />
      )}
    </View>
  );
}
