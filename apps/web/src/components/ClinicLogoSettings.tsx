import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApi } from "../lib/auth";
import { useBranding } from "../lib/branding";
import { CLINIC_LOGO_ACCEPT, validateClinicLogoFile } from "../lib/clinic-logo";
import { ME_QUERY_KEY, useMe } from "../lib/me";
import { putToS3 } from "../lib/upload";
import { Button, Card, ErrorNote, SectionTitle } from "./ui";

/**
 * "Klinik / Marka Logosu": diyetisyen logosunu yükler, değiştirir veya kaldırır. Logo, diyet ve
 * alışveriş listesi PDF'lerinin antetinde öne çıkar; NutFeat yalnızca footer'da küçük imza olarak kalır.
 */
export function ClinicLogoSettings() {
  const api = useApi();
  const qc = useQueryClient();
  const me = useMe();
  const fileRef = useRef<HTMLInputElement>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const logoUrl = localPreview ?? me.data?.clinicLogoUrl ?? null;

  useEffect(() => () => void (localPreview && URL.revokeObjectURL(localPreview)), [localPreview]);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const checked = validateClinicLogoFile(file);
      if (!checked.ok) throw new Error(checked.error);
      const ticket = await api.clinicLogoUploadUrl({ mimeType: checked.mimeType, sizeBytes: file.size });
      await putToS3(ticket, file);
      return api.setClinicLogo(ticket.key);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ME_QUERY_KEY }),
    onError: () => setLocalPreview(null),
  });
  const remove = useMutation({
    mutationFn: () => api.removeClinicLogo(),
    onSuccess: () => {
      setLocalPreview(null);
      void qc.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });

  const pick = (file: File) => {
    const checked = validateClinicLogoFile(file);
    if (!checked.ok) {
      setPickError(checked.error);
      return;
    }
    setPickError(null);
    setLocalPreview(URL.createObjectURL(file));
    upload.mutate(file);
  };

  return (
    <Card className="mt-6 p-6">
      <SectionTitle>Klinik / Marka Logosu</SectionTitle>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-4">
          <div
            className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-border-soft bg-bg-surface p-4"
            aria-label="Logo önizlemesi"
          >
            {logoUrl ? (
              <img src={logoUrl} alt="Klinik logosu" className="max-h-24 max-w-full object-contain" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-text-secondary">
                <ImagePlus className="h-7 w-7 text-accent-gold" aria-hidden />
                <span className="text-sm">Henüz logo yüklenmedi</span>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={CLINIC_LOGO_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) pick(f);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" loading={upload.isPending} onClick={() => fileRef.current?.click()}>
              {!upload.isPending && <Upload className="h-4 w-4" />}{" "}
              {me.data?.clinicLogoUrl ? "Logoyu Değiştir" : "Logo Yükle"}
            </Button>
            {me.data?.clinicLogoUrl && (
              <Button variant="ghost" loading={remove.isPending} onClick={() => remove.mutate()}>
                <Trash2 className="h-4 w-4" /> Kaldır
              </Button>
            )}
          </div>
          <p className="text-xs text-text-secondary">
            PNG, JPG, WebP veya SVG · en fazla 2 MB. En iyi sonuç için şeffaf arka planlı, yatay bir logo
            kullanın.
          </p>
          {pickError && <p className="text-sm text-status-danger">{pickError}</p>}
          <ErrorNote error={upload.error ?? remove.error} />
        </div>
        <PdfHeaderPreview logoUrl={logoUrl} />
      </div>
    </Card>
  );
}

/** Diyet & alışveriş listesi PDF antetinin küçük önizlemesi (PDF şablonuyla aynı marka hiyerarşisi). */
function PdfHeaderPreview({ logoUrl }: { logoUrl: string | null }) {
  const b = useBranding();
  const primary = b.clinicName || b.dietitianName;
  const who = (b.clinicName ? [b.dietitianName, b.dietitianTitle] : [b.dietitianTitle])
    .filter(Boolean)
    .join(" · ");
  return (
    <figure className="space-y-2">
      <div className="rounded-2xl border border-border-soft bg-bg-canvas p-5 shadow-sm">
        <div className="flex items-center gap-3">
          {logoUrl && <img src={logoUrl} alt="" className="max-h-14 max-w-[140px] object-contain" />}
          <div className="min-w-0 flex-1">
            <p
              className={`truncate font-semibold text-text-primary ${logoUrl ? "text-sm" : "text-base tracking-wide"}`}
            >
              {primary}
            </p>
            {who && (
              <p
                className={`truncate text-[11px] ${logoUrl ? "text-text-secondary" : "tracking-wide text-accent-gold-dark"}`}
              >
                {who}
              </p>
            )}
            {b.contact && <p className="truncate text-[10px] text-text-secondary">{b.contact}</p>}
          </div>
          <span className="hidden text-[9px] uppercase tracking-[0.15em] text-accent-gold-dark sm:block">
            Diyet Listesi
          </span>
        </div>
        <div className="mt-3 border-t border-accent-gold" />
        <div className="mt-[2px] border-t border-border-soft" />
        <div className="mt-4 space-y-2" aria-hidden>
          <div className="h-2.5 w-2/5 rounded bg-bg-elevated" />
          <div className="h-2 w-full rounded bg-bg-surface" />
          <div className="h-2 w-11/12 rounded bg-bg-surface" />
          <div className="h-2 w-4/5 rounded bg-bg-surface" />
        </div>
        <div className="mt-5 flex items-center gap-1.5 border-t border-border-soft pt-2 text-[9px] text-text-secondary">
          <img src="/brand/logo-mark.png" alt="" className="h-4 w-4 opacity-55" />
          <span className="opacity-80">Powered by NutFeat</span>
          <span className="ml-auto">1 / 1</span>
        </div>
      </div>
      <figcaption className="text-xs text-text-secondary">
        Diyet Listesi ve Alışveriş Listesi PDF'lerinde aynı antet kullanılır. Logo yoksa yalnızca adınız ve
        unvanınız gösterilir.
      </figcaption>
    </figure>
  );
}
