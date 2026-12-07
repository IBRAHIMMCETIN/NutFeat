import { Feather } from "@expo/vector-icons";
import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_QUICK_EMOJIS,
  insertEmoji,
  type Message,
  type MessagesPage,
} from "@nutfeat/shared";
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../lib/auth";
import { errorHaptic, tapHaptic } from "../lib/haptics";
import { Avatar } from "./Avatar";
import { Body, ErrorText, Eyebrow } from "./ui";

const PAGE = 30;
const POLL_MS = 15_000;

const timeFmt = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long" });
const dayKey = (iso: string) => new Date(iso).toDateString();

export interface ChatThreadProps {
  /** Konuşmanın danışanı (API kapsamı JWT'den yine doğrulanır). */
  clientId: string;
  /** Ekranı kullanan taraf: kendi baloncukları sağda ve altın renkte çizilir. */
  viewer: "CLIENT" | "DIETITIAN";
  eyebrow: string;
  title: string;
  avatar?: { name: string; uri?: string | null } | null;
  emptyTitle: string;
  emptyText: string;
  /** Konuşma okundu işaretlenince (rozet/sayaç önbelleklerini güncellemek için). */
  onMarkedRead?: () => void;
  /** Ekran zemini (danışan: fildişi, Klinik Modu: kum). */
  background?: string;
  headerRight?: ReactNode;
}

/**
 * Diyetisyen ↔ danışan 1-1 sohbet gövdesi (danışan "Diyetisyenime Yaz" ve Klinik Modu ortak).
 * 15 sn'de bir yoklama (polling); ekran açıkken gelen mesajlar okundu sayılır.
 */
export function ChatThread({
  clientId,
  viewer,
  eyebrow,
  title,
  avatar,
  emptyTitle,
  emptyText,
  onMarkedRead,
  background = "#F8F4ED",
  headerRight,
}: ChatThreadProps) {
  const { api } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const selection = useRef<{ start: number; end: number } | null>(null);
  const [caret, setCaret] = useState<{ start: number; end: number } | undefined>(undefined);
  const addEmoji = (emoji: string) => {
    const next = insertEmoji(text, selection.current, emoji, MESSAGE_MAX_LENGTH);
    tapHaptic();
    setText(next.text);
    selection.current = { start: next.caret, end: next.caret };
    setCaret({ start: next.caret, end: next.caret });
  };
  const queryKey = useMemo(() => ["messages", clientId] as const, [clientId]);

  const q = useInfiniteQuery({
    queryKey,
    enabled: !!clientId,
    queryFn: ({ pageParam }) =>
      api.messages(clientId, { limit: PAGE, ...(pageParam ? { cursor: pageParam } : {}) }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: POLL_MS,
  });
  // API en yeniden eskiye döner; ters (inverted) liste ile en yeni mesaj altta görünür.
  const items = useMemo(() => {
    const seen = new Set<string>();
    return (q.data?.pages.flatMap((p) => p.items) ?? []).filter((m) =>
      seen.has(m.id) ? false : (seen.add(m.id), true),
    );
  }, [q.data]);
  const unread = q.data?.pages[0]?.unread ?? 0;

  const markRead = useMutation({
    mutationFn: () => api.markMessagesRead(clientId),
    onSuccess: () => onMarkedRead?.(),
  });
  useEffect(() => {
    if (unread > 0 && !markRead.isPending) markRead.mutate();
  }, [unread]);

  const send = useMutation({
    mutationFn: (body: string) => api.sendMessage(clientId, { text: body }),
    onMutate: () => tapHaptic(),
    onSuccess: (message: Message) => {
      setText("");
      setEmojiOpen(false);
      selection.current = null;
      setCaret(undefined);
      qc.setQueryData<InfiniteData<MessagesPage, string | null>>(queryKey, (old) => {
        const [first, ...rest] = old?.pages ?? [];
        if (!old || !first) return old;
        return { ...old, pages: [{ ...first, items: [message, ...first.items] }, ...rest] };
      });
    },
    onError: () => errorHaptic(),
  });
  const submit = () => {
    const body = text.trim();
    if (body && !send.isPending) send.mutate(body);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View className="flex-row items-center gap-3 border-b border-hairline px-5 pb-3 pt-2">
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Geri"
            className="h-11 w-11 items-center justify-center rounded-full"
          >
            <Feather name="chevron-left" size={24} color="#2B241E" />
          </Pressable>
          {avatar && <Avatar name={avatar.name} uri={avatar.uri} size="sm" />}
          <View className="flex-1">
            <Eyebrow>{eyebrow}</Eyebrow>
            <Text className="font-serif text-lg text-text-primary" numberOfLines={1}>
              {title}
            </Text>
          </View>
          {headerRight}
        </View>

        <FlatList
          inverted
          data={items}
          keyExtractor={(m) => m.id}
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
          onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && void q.fetchNextPage()}
          onEndReachedThreshold={0.3}
          ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator color="#B89356" /> : undefined}
          ListEmptyComponent={
            q.isLoading ? (
              <ActivityIndicator color="#B89356" />
            ) : (
              <View
                className="flex-1 items-center justify-center gap-2 px-6"
                style={{ transform: [{ scaleY: -1 }] }}
              >
                <Feather name="message-circle" size={26} color="#B89356" />
                <Text className="font-serif text-xl text-text-primary">{emptyTitle}</Text>
                <Body className="text-center">{emptyText}</Body>
              </View>
            )
          }
          renderItem={({ item, index }) => {
            const mine = item.senderRole === viewer;
            // Ters listede bir sonraki öğe daha eski mesajdır: gün değişiyorsa gün başlığı gösterilir.
            const older = items[index + 1];
            const showDay = !older || dayKey(older.createdAt) !== dayKey(item.createdAt);
            return (
              <View className="gap-2">
                {showDay && (
                  <Text className="text-center font-sans text-[11px] uppercase tracking-[1.5px] text-text-secondary">
                    {dayFmt.format(new Date(item.createdAt))}
                  </Text>
                )}
                <View className={`flex-row ${mine ? "justify-end" : "justify-start"}`}>
                  <View
                    className={`max-w-[80%] rounded-3xl px-4 py-2.5 ${
                      mine
                        ? "rounded-br-md bg-accent-gold-dark"
                        : "rounded-bl-md border border-hairline bg-offwhite"
                    }`}
                  >
                    <Text className={`font-sans text-[15px] ${mine ? "text-white" : "text-text-primary"}`}>
                      {item.text}
                    </Text>
                    <View className="mt-1 flex-row items-center justify-end gap-1">
                      <Text
                        className={`font-sans text-[10px] ${mine ? "text-white/75" : "text-text-secondary"}`}
                      >
                        {timeFmt.format(new Date(item.createdAt))}
                      </Text>
                      {mine && item.readAt && <Feather name="check-circle" size={10} color="#FFFFFFBF" />}
                    </View>
                  </View>
                </View>
              </View>
            );
          }}
        />

        <View className="gap-2 border-t border-hairline bg-offwhite px-4 pb-3 pt-3">
          <ErrorText error={q.error ?? send.error} />
          {emojiOpen && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="always"
              accessibilityLabel="Hızlı emoji şeridi"
              contentContainerStyle={{ gap: 4, paddingHorizontal: 2 }}
              className="rounded-3xl border border-hairline bg-ivory py-1.5"
            >
              {MESSAGE_QUICK_EMOJIS.map((emoji) => (
                <Pressable
                  key={emoji}
                  onPress={() => addEmoji(emoji)}
                  accessibilityLabel={`${emoji} ekle`}
                  hitSlop={4}
                  className="h-10 w-10 items-center justify-center rounded-full active:bg-champagne"
                >
                  <Text style={{ fontSize: 22 }}>{emoji}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <View className="flex-row items-end gap-2">
            <Pressable
              onPress={() => {
                tapHaptic();
                setEmojiOpen((v) => !v);
              }}
              accessibilityLabel={emojiOpen ? "Emoji şeridini kapat" : "Emoji ekle"}
              accessibilityState={{ expanded: emojiOpen }}
              className={`h-11 w-11 items-center justify-center rounded-full border border-hairline ${
                emojiOpen ? "bg-champagne" : "bg-ivory"
              }`}
            >
              <Feather name={emojiOpen ? "x" : "smile"} size={20} color="#9C7A47" />
            </Pressable>
            <TextInput
              value={text}
              onChangeText={(v) => {
                setText(v);
                setCaret(undefined);
              }}
              selection={caret}
              onSelectionChange={(e) => {
                selection.current = e.nativeEvent.selection;
                setCaret(undefined);
              }}
              multiline
              maxLength={MESSAGE_MAX_LENGTH}
              placeholder="Mesajınızı yazın…"
              placeholderTextColor="#6B605680"
              accessibilityLabel="Mesaj"
              className="max-h-32 min-h-[44px] flex-1 rounded-3xl border border-hairline bg-ivory px-4 py-2.5 font-sans text-[15px] text-text-primary"
            />
            <Pressable
              onPress={submit}
              disabled={!text.trim() || send.isPending}
              accessibilityLabel="Gönder"
              className={`h-11 w-11 items-center justify-center rounded-full bg-accent-gold-dark ${
                text.trim() && !send.isPending ? "active:opacity-80" : "opacity-40"
              }`}
            >
              {send.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Feather name="send" size={18} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
