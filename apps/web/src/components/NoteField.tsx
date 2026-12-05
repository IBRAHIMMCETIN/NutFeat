import { useRef } from "react";
import { EmojiPicker } from "./EmojiPicker";
import { Field } from "./ui";

/** Emoji destekli not / yorum alanı (tek satır veya çok satırlı). */
export function NoteField({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  return (
    <Field label={label}>
      <div className="flex items-start gap-2">
        {multiline ? (
          <textarea
            ref={(el) => {
              ref.current = el;
            }}
            className="input min-h-24 flex-1"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input
            ref={(el) => {
              ref.current = el;
            }}
            className="input flex-1"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        <EmojiPicker targetRef={ref} value={value} onChange={onChange} />
      </div>
    </Field>
  );
}
