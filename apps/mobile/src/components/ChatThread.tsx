import { Feather } from "@expo/vector-icons";
import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_QUICK_EMOJIS,
  insertEmoji,
  type Message,
  type MessagesPage,
} from "@nutfeat/shared";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../lib/auth";
import {
  buildChatRows,
  chatPollInterval,
  insertSentMessage,
  makePendingMessage,
  mergeLatestPage,
  newestMessageId,
  rowCreatedAt,
  type ChatRow,
  type PendingMessage,
} from "../lib/chat-live";
import { errorHaptic, tapHaptic } from "../lib/haptics";
import { Avatar } from "./Avatar";
import { Body, ErrorText, Eyebrow } from "./ui";

const PAGE = 30;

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

/** Ekran odakta mı ve uygulama ön planda mı? (yoklama yalnızca ikisi birden doğruyken çalışır). */
function useLivePolling(): number | false {
  const [focused, setFocused] = useState(false);
  const [appState, setAppState] = useState<string>(AppState.currentState ?? "active");
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", setAppState);
    return () => sub.remove();
  }, []);
  return chatPollInterval(focused, appState);
}

/** Klavye açık mı? (açıkken alt güvenli alan boşluğu kaldırılır, yazma çubuğu klavyeye yapışır). */
function useKeyboardVisible(onShow: () => void): boolean {
  const [visible, setVisible] = useState(false);
  const showRef = useRef(onShow);
  showRef.current = onShow;
  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const a = Keyboard.addListener(showEvt, () => {
      setVisible(true);
      showRef.current();
    });
    const b = Keyboard.addListener(hideEvt, () => setVisible(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return visible;
}

/**
 * Diyetisyen ↔ danışan 1-1 canlı sohbet gövdesi (danışan "Diyetisyenime Yaz" ve Klinik Modu ortak).
 * Ekran açık ve uygulama ön plandayken 2 sn'de bir en yeni sayfa yoklanır ve önbelleğe birleştirilir;
 * ekrandan çıkınca / arka plana alınınca yoklama durur. Gönderilen mesaj anında geçici baloncuk olarak
 * düşer (Optimistic UI), sunucu yanıtıyla gerçek mesaja dönüşür. Açıkken gelen mesajlar okundu sayılır.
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
  const listRef = useRef<FlatList<ChatRow>>(null);
  const nearBottom = useRef(true);
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [pending, setPending] = useState<PendingMessage[]>([]);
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
  const pollMs = useLivePolling();

  // Ters (inverted) listede "en alt" ofset 0'dır: scrollToOffset(0) = görsel olarak scrollToEnd.
  const scrollToLatest = useCallback((animated = true) => {
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset: 0, animated }));
  }, []);
  const keyboardVisible = useKeyboardVisible(() => scrollToLatest());

  const q = useInfiniteQuery({
    queryKey,
    enabled: !!clientId,
    queryFn: ({ pageParam }) =>
      api.messages(clientId, { limit: PAGE, ...(pageParam ? { cursor: pageParam } : {}) }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });

  // Canlı akış: yalnızca en yeni sayfa 2 sn'de bir çekilir (eski sayfalar yeniden indirilmez).
  const live = useQuery({
    queryKey: ["messages-live", clientId],
    enabled: !!clientId && q.isSuccess && pollMs !== false,
    queryFn: () => api.messages(clientId, { limit: PAGE }),
    refetchInterval: pollMs,
    refetchIntervalInBackground: false,
    staleTime: 0,
    gcTime: 0,
  });
  useEffect(() => {
    if (!live.data) return;
    qc.setQueryData<InfiniteData<MessagesPage, string | null>>(queryKey, (old) =>
      mergeLatestPage(old, live.data),
    );
  }, [live.data, live.dataUpdatedAt, qc, queryKey]);

  const rows = useMemo(() => buildChatRows(q.data?.pages, pending), [q.data, pending]);
  const unread = q.data?.pages[0]?.unread ?? 0;
  const newestId = newestMessageId(q.data?.pages);

  // Yeni mesaj geldiğinde (kullanıcı geçmişi okumuyorsa) en alta kaydır.
  useEffect(() => {
    if (newestId && nearBottom.current) scrollToLatest();
  }, [newestId, scrollToLatest]);

  const markRead = useMutation({
    mutationFn: () => api.markMessagesRead(clientId),
    onSuccess: () => onMarkedRead?.(),
  });
  useEffect(() => {
    if (unread > 0 && pollMs !== false && !markRead.isPending) markRead.mutate();
  }, [unread, pollMs]);

  const send = useMutation({
    mutationFn: (p: PendingMessage) => api.sendMessage(clientId, { text: p.text }),
    onMutate: (p) => {
      tapHaptic();
      setPending((list) => [...list.filter((x) => x.tempId !== p.tempId), { ...p, status: "sending" }]);
      nearBottom.current = true;
      scrollToLatest();
    },
    onSuccess: (message: Message, p) => {
      // Geçici baloncuk, sunucunun döndürdüğü gerçek mesajla değiştirilir.
      qc.setQueryData<InfiniteData<MessagesPage, string | null>>(queryKey, (old) =>
        insertSentMessage(old, message),
      );
      setPending((list) => list.filter((x) => x.tempId !== p.tempId));
    },
    onError: (_err, p) => {
      errorHaptic();
      setPending((list) => list.map((x) => (x.tempId === p.tempId ? { ...x, status: "failed" } : x)));
    },
  });
  const submit = () => {
    const body = text.trim();
    if (!body) return;
    setText("");
    setEmojiOpen(false);
    selection.current = null;
    setCaret(undefined);
    send.mutate(makePendingMessage(body));
  };
  const retry = (p: PendingMessage) => send.mutate(p);
  const discard = (p: PendingMessage) => setPending((list) => list.filter((x) => x.tempId !== p.tempId));

  const renderBubble = (mine: boolean, body: string, createdAt: string, footer: ReactNode) => (
    <View className={`flex-row ${mine ? "justify-end" : "justify-start"}`}>
      <View
        className={`max-w-[80%] rounded-3xl px-4 py-2.5 ${
          mine ? "rounded-br-md bg-accent-gold-dark" : "rounded-bl-md border border-hairline bg-offwhite"
        }`}
      >
        <Text className={`font-sans text-[15px] ${mine ? "text-white" : "text-text-primary"}`}>{body}</Text>
        <View className="mt-1 flex-row items-center justify-end gap-1">
          <Text className={`font-sans text-[10px] ${mine ? "text-white/75" : "text-text-secondary"}`}>
            {timeFmt.format(new Date(createdAt))}
          </Text>
          {footer}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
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
            <View className="flex-row items-center gap-1.5" accessibilityLabel="Canlı bağlantı durumu">
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: pollMs !== false && !live.isError ? "#7A9178" : "#C9BBA6",
                }}
              />
              <Text className="font-sans text-[11px] text-text-secondary">
                {pending.some((p) => p.status === "sending")
                  ? "Gönderiliyor…"
                  : pollMs !== false && !live.isError
                    ? "Canlı · mesajlar anında güncellenir"
                    : "Bağlantı bekleniyor"}
              </Text>
            </View>
          </View>
          {headerRight}
        </View>

        <FlatList
          ref={listRef}
          inverted
          data={rows}
          keyExtractor={(r) => r.key}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
          onScroll={(e) => {
            nearBottom.current = e.nativeEvent.contentOffset.y < 120;
          }}
          scrollEventThrottle={64}
          maintainVisibleContentPosition={{ minIndexForVisible: 1, autoscrollToTopThreshold: 120 }}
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
            // Ters listede bir sonraki öğe daha eski mesajdır: gün değişiyorsa gün başlığı gösterilir.
            const older = rows[index + 1];
            const at = rowCreatedAt(item);
            const showDay = !older || dayKey(rowCreatedAt(older)) !== dayKey(at);
            const dayHeader = showDay && (
              <Text className="text-center font-sans text-[11px] uppercase tracking-[1.5px] text-text-secondary">
                {dayFmt.format(new Date(at))}
              </Text>
            );
            if (item.kind === "pending") {
              const p = item.pending;
              const failed = p.status === "failed";
              return (
                <View className="gap-2" style={{ opacity: failed ? 1 : 0.75 }}>
                  {dayHeader}
                  {renderBubble(
                    true,
                    p.text,
                    p.createdAt,
                    <Feather name={failed ? "alert-circle" : "clock"} size={10} color="#FFFFFFBF" />,
                  )}
                  {failed && (
                    <View className="flex-row justify-end gap-4 pr-2">
                      <Text className="font-sans text-[11px] text-status-danger">Gönderilemedi</Text>
                      <Pressable onPress={() => retry(p)} hitSlop={8} accessibilityLabel="Tekrar gönder">
                        <Text className="font-sans-semibold text-[11px] text-accent-gold-dark">
                          Tekrar dene
                        </Text>
                      </Pressable>
                      <Pressable onPress={() => discard(p)} hitSlop={8} accessibilityLabel="Mesajı sil">
                        <Text className="font-sans text-[11px] text-text-secondary">Sil</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            }
            const m = item.message;
            const mine = m.senderRole === viewer;
            return (
              <View className="gap-2">
                {dayHeader}
                {renderBubble(
                  mine,
                  m.text,
                  m.createdAt,
                  mine && m.readAt ? <Feather name="check-circle" size={10} color="#FFFFFFBF" /> : null,
                )}
              </View>
            );
          }}
        />

        <SafeAreaView
          edges={keyboardVisible ? [] : ["bottom"]}
          style={{ backgroundColor: "#FDFBF7" }}
          className="border-t border-hairline"
        >
          <View className="gap-2 px-4 pb-3 pt-3">
            <ErrorText error={q.error} />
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
                onFocus={() => scrollToLatest()}
                multiline
                maxLength={MESSAGE_MAX_LENGTH}
                placeholder="Mesajınızı yazın…"
                placeholderTextColor="#6B605680"
                accessibilityLabel="Mesaj"
                className="max-h-32 min-h-[44px] flex-1 rounded-3xl border border-hairline bg-ivory px-4 py-2.5 font-sans text-[15px] text-text-primary"
              />
              <Pressable
                onPress={submit}
                disabled={!text.trim()}
                accessibilityLabel="Gönder"
                className={`h-11 w-11 items-center justify-center rounded-full bg-accent-gold-dark ${
                  text.trim() ? "active:opacity-80" : "opacity-40"
                }`}
              >
                <Feather name="send" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
