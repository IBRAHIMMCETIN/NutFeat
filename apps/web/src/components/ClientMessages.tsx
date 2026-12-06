import { MESSAGE_MAX_LENGTH, type Message, type MessagesPage } from "@nutfeat/shared";
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { CheckCheck, MessageCircle, Send } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useLocation } from "react-router";
import { useApi } from "../lib/auth";
import { fmtMessageTime, groupMessagesByDay } from "../lib/messages";
import { EmojiPicker, MESSAGE_EMOJI_GROUPS } from "./EmojiPicker";
import { Button, Card, ErrorNote, SectionTitle } from "./ui";

const PAGE = 30;
/** Açık konuşma yeni mesajlar için bu aralıkla yenilenir. */
const POLL_MS = 15_000;

/**
 * Danışan Profili → Mesajlar: diyetisyen ↔ danışan 1-1 sohbet.
 * Panel açıkken danışanın okunmamış mesajları okundu işaretlenir (menü rozeti düşer).
 */
export function ClientMessages({ clientId, clientName }: { clientId: string; clientName: string }) {
  const api = useApi();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const anchorRef = useRef<HTMLDivElement>(null);
  // Mesaj kutusundan `#messages` ile gelindiyse panele kaydır.
  useEffect(() => {
    if (location.hash === "#messages")
      anchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash]);
  const queryKey = useMemo(() => ["messages", clientId] as const, [clientId]);

  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      api.messages(clientId, { limit: PAGE, ...(pageParam ? { cursor: pageParam } : {}) }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: POLL_MS,
  });

  const newestFirst = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  const groups = useMemo(() => groupMessagesByDay(newestFirst), [newestFirst]);
  const unread = q.data?.pages[0]?.unread ?? 0;
  const newestId = newestFirst[0]?.id;

  const markRead = useMutation({
    mutationFn: () => api.markMessagesRead(clientId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["message-threads"] });
      void qc.invalidateQueries({ queryKey });
    },
  });
  useEffect(() => {
    if (unread > 0 && !markRead.isPending) markRead.mutate();
  }, [unread]);

  // Yeni mesaj gelince (veya ilk yüklemede) en alta kaydır.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [newestId]);

  const send = useMutation({
    mutationFn: (body: string) => api.sendMessage(clientId, { text: body }),
    onSuccess: (message: Message) => {
      setText("");
      qc.setQueryData<InfiniteData<MessagesPage, string | null>>(queryKey, (old) => {
        if (!old) return old;
        const [first, ...rest] = old.pages;
        if (!first) return old;
        return { ...old, pages: [{ ...first, items: [message, ...first.items] }, ...rest] };
      });
      void qc.invalidateQueries({ queryKey: ["message-threads"] });
    },
  });

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (body && !send.isPending) send.mutate(body);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <Card className="p-6">
      <div id="messages" ref={anchorRef} className="scroll-mt-24" />
      <SectionTitle>
        <span className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-accent-gold" strokeWidth={1.6} /> Mesajlar
        </span>
      </SectionTitle>
      <ErrorNote error={q.error} />

      <div
        ref={scrollRef}
        className="h-80 space-y-4 overflow-y-auto rounded-2xl border border-hairline bg-bg-canvas/60 p-4"
        aria-live="polite"
      >
        {q.hasNextPage && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => void q.fetchNextPage()}
              disabled={q.isFetchingNextPage}
              className="text-xs text-champagne-gold hover:underline disabled:opacity-50"
            >
              {q.isFetchingNextPage ? "Yükleniyor…" : "Önceki mesajlar"}
            </button>
          </div>
        )}
        {!q.isLoading && groups.length === 0 && (
          <p className="py-12 text-center text-sm text-text-secondary">
            {clientName} ile henüz mesajlaşmadınız. İlk mesajınız danışanın uygulamasına bildirim olarak
            düşer.
          </p>
        )}
        {groups.map((g) => (
          <div key={g.day} className="space-y-2">
            <p className="text-center text-[11px] uppercase tracking-[0.14em] text-text-secondary">
              {g.label}
            </p>
            {g.items.map((m) => {
              const mine = m.senderRole === "DIETITIAN";
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-soft ${
                      mine
                        ? "rounded-br-md bg-accent-gold-dark text-white"
                        : "rounded-bl-md border border-hairline bg-bg-surface text-text-primary"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    <p
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                        mine ? "text-white/75" : "text-text-secondary"
                      }`}
                    >
                      {fmtMessageTime(m.createdAt)}
                      {mine && m.readAt && <CheckCheck className="h-3 w-3" aria-label="Okundu" />}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="mt-3 flex items-end gap-2">
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder={`${clientName} için mesaj yazın… (Enter gönderir, Shift+Enter yeni satır)`}
          className="min-h-[44px] flex-1 resize-none rounded-xl border border-hairline bg-offwhite px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-gold"
          aria-label="Mesaj"
        />
        <EmojiPicker
          targetRef={inputRef}
          value={text}
          onChange={setText}
          groups={MESSAGE_EMOJI_GROUPS}
          maxLength={MESSAGE_MAX_LENGTH}
        />
        <Button type="submit" loading={send.isPending} disabled={!text.trim()} aria-label="Gönder">
          <Send className="h-4 w-4" />
        </Button>
      </form>
      <ErrorNote error={send.error} />
    </Card>
  );
}
