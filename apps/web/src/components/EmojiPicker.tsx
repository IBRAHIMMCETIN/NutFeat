import { MESSAGE_QUICK_EMOJIS } from "@nutfeat/shared";
import { Smile } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";

/** Klinik diyetisyen–danışan iletişimi için gruplanmış hızlı emojiler. */
export const EMOJI_GROUPS: { title: string; emojis: string[] }[] = [
  { title: "Olumlu", emojis: ["👏", "💪", "🥗", "💧", "✨", "👍", "❤️", "😊", "🔥", "🍋", "🌟", "🎉"] },
  { title: "Uyarı", emojis: ["⚠️", "👎", "❌", "🤔", "😬", "🛑", "📉", "🍔", "🍬", "⏰", "🧂", "🥤"] },
  { title: "Beslenme", emojis: ["🥦", "🍎", "🥚", "🐟", "🥑", "🫒", "🥛", "🍞", "🥜", "🍓"] },
  { title: "Su · Uyku · Hareket", emojis: ["🚰", "😴", "🚶", "🏃", "🧘", "🏋️", "⚖️", "📈"] },
];

/** Diyetisyen ↔ danışan mesajlaşmasında sık kullanılan emojiler (mobil ile aynı set). */
export const MESSAGE_EMOJI_GROUPS = [{ title: "Sık kullanılanlar", emojis: [...MESSAGE_QUICK_EMOJIS] }];

type TextTarget = HTMLInputElement | HTMLTextAreaElement;

/** İmlecin olduğu yere emoji ekler; 4 bayt UTF-8 karakterler olduğu gibi korunur. */
export function insertAtCursor(
  el: TextTarget | null,
  current: string,
  emoji: string,
  maxLength?: number,
): { value: string; caret: number } {
  const start = el?.selectionStart ?? current.length;
  const end = el?.selectionEnd ?? current.length;
  const value = current.slice(0, start) + emoji + current.slice(end);
  // Sınırı aşacaksa emoji yarım (bozuk vekil çift) eklenmez; metin olduğu gibi kalır.
  if (maxLength !== undefined && value.length > maxLength) return { value: current, caret: end };
  return { value, caret: start + emoji.length };
}

/**
 * Zarif, kompakt hızlı emoji seçici: yorum ve not alanlarının yanında açılan buzlu cam panel.
 */
export function EmojiPicker({
  targetRef,
  value,
  onChange,
  groups = EMOJI_GROUPS,
  maxLength,
  placement = "up",
}: {
  targetRef: RefObject<TextTarget | null>;
  value: string;
  onChange: (next: string) => void;
  /** Gösterilecek emoji grupları; varsayılan klinik yorum seti. */
  groups?: { title: string; emojis: string[] }[];
  maxLength?: number;
  placement?: "up" | "down";
}) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function pick(emoji: string) {
    const el = targetRef.current;
    const { value: next, caret } = insertAtCursor(el, value, emoji, maxLength);
    onChange(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  }

  return (
    <div className="relative" ref={panel}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-offwhite text-champagne-gold transition hover:bg-champagne lg:h-9 lg:w-9"
        aria-label="Hızlı emoji ekle"
        aria-expanded={open}
      >
        <Smile className="h-4 w-4" strokeWidth={1.7} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Hızlı emoji seçici"
          className={`glass absolute right-0 z-30 w-72 rounded-2xl border p-3 ${placement === "up" ? "bottom-11" : "top-11"}`}
        >
          {groups.map((group) => (
            <div key={group.title} className="mb-2 last:mb-0">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
                {group.title}
              </p>
              <div className="flex flex-wrap gap-1">
                {group.emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => pick(emoji)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-lg transition hover:scale-110 hover:bg-champagne/80"
                    aria-label={`${emoji} ekle`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
