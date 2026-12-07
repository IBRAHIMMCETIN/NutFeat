import { HEALTH_DATA_CONSENT_TEXT, KVKK_DISCLOSURE_TEXT, type LegalDocument } from "@nutfeat/shared";
import { FileText, X } from "lucide-react";
import { useEffect, useState } from "react";

/** KVKK yasal metninin tam hali (packages/shared tek kaynak). */
export function LegalDocumentModal({ doc, onClose }: { doc: LegalDocument; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/40 p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={doc.title}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-offwhite shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-4">
          <div>
            <p className="font-serif text-xl text-text-primary">{doc.title}</p>
            <p className="text-xs text-text-secondary">Metin sürümü: {doc.version}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-full p-1.5 hover:bg-bg-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-5 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-text-secondary">
          {doc.sections.map((s) => (
            <section key={s.heading} className="space-y-2">
              <h3 className="font-semibold text-text-primary">{s.heading}</h3>
              {(s.paragraphs ?? []).map((p) => (
                <p key={p}>{p}</p>
              ))}
              {s.items && (
                <ul className="list-disc space-y-1 pl-5 marker:text-accent-gold-dark">
                  {s.items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Aydınlatma Metni ve Açık Rıza Metni bağlantıları; tıklanınca tam metin açılır. */
export function LegalLinks({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState<LegalDocument | null>(null);
  return (
    <span className={className}>
      {[
        [KVKK_DISCLOSURE_TEXT, "Aydınlatma Metni"],
        [HEALTH_DATA_CONSENT_TEXT, "Sağlık Verisi Açık Rıza Metni"],
      ].map(([doc, label], i) => (
        <span key={label as string}>
          {i > 0 && " · "}
          <button
            type="button"
            onClick={() => setOpen(doc as LegalDocument)}
            className="inline-flex min-h-11 items-center gap-1 underline decoration-champagne-gold/60 underline-offset-2 hover:text-accent-gold-dark lg:min-h-0"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden />
            {label as string}
          </button>
        </span>
      ))}
      {open && <LegalDocumentModal doc={open} onClose={() => setOpen(null)} />}
    </span>
  );
}
