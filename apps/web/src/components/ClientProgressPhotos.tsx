import { CONSENT_POLICY_VERSION, type PhotoAngle, type ProgressPhotoSession } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Columns2, Images, Lock, ShieldCheck, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useApi } from "../lib/auth";
import { ME_QUERY_KEY, useDisplayName, useMe } from "../lib/me";
import {
  ANGLES,
  ANGLE_LABELS_TR,
  PLEDGE_POINTS,
  defaultComparison,
  photoDateLabel,
  watermarkText,
} from "../lib/progress-photos";
import { Bone } from "./Skeleton";
import { Button, EmptyState, ErrorNote, SectionTitle } from "./ui";

/** Pencere odağı kaybolduğunda (ekran görüntüsü aracı, sekme değişimi) görselleri bulanıklaştırır. */
function usePageObscured(): boolean {
  const [obscured, setObscured] = useState(false);
  useEffect(() => {
    const hide = () => setObscured(true);
    const show = () => setObscured(document.visibilityState !== "visible");
    window.addEventListener("blur", hide);
    window.addEventListener("focus", show);
    document.addEventListener("visibilitychange", show);
    return () => {
      window.removeEventListener("blur", hide);
      window.removeEventListener("focus", show);
      document.removeEventListener("visibilitychange", show);
    };
  }, []);
  return obscured;
}

/**
 * Korumalı görsel: sağ tık / sürükleme / seçim engelli, yazdırmada gizli ve üzerinde
 * danışan adı + tarih + diyetisyen bilgisini taşıyan yarı saydam dinamik filigran.
 */
function ProtectedPhoto({
  url,
  alt,
  watermark,
  obscured,
}: {
  url?: string;
  alt: string;
  watermark: string;
  obscured: boolean;
}) {
  return (
    <div
      className="relative aspect-[3/4] select-none overflow-hidden rounded-2xl bg-bg-elevated print:hidden"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      data-testid="protected-photo"
    >
      {url ? (
        <>
          <img
            src={url}
            alt={alt}
            draggable={false}
            className={`pointer-events-none h-full w-full object-cover transition ${obscured ? "blur-xl" : ""}`}
          />
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -inset-1/2 flex -rotate-[30deg] flex-col justify-around">
              {Array.from({ length: 9 }, (_, row) => (
                <p
                  key={row}
                  className="whitespace-nowrap text-center font-sans text-[11px] font-semibold tracking-wide text-white/35 [text-shadow:0_0_2px_rgba(43,36,30,0.45)]"
                >
                  {`${watermark}   •   `.repeat(4)}
                </p>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="flex h-full items-center justify-center p-3 text-center text-xs text-text-secondary">
          Fotoğraf yok
        </div>
      )}
    </div>
  );
}

function PledgeModal({ onClose }: { onClose: () => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const [checked, setChecked] = useState(false);
  const accept = useMutation({
    mutationFn: () => api.photoPrivacyPledge({ policyVersion: CONSENT_POLICY_VERSION, accepted: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ME_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: ["progressPhotos"] });
      onClose();
    },
  });
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/40 p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="KVKK & Danışan Mahremiyeti Taahhütnamesi"
        className="w-full max-w-xl space-y-4 rounded-2xl bg-offwhite p-6 shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-elevated text-accent-gold-dark">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="font-serif text-xl text-text-primary">KVKK & Danışan Mahremiyeti Taahhütnamesi</h3>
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
        <p className="text-sm text-text-secondary">
          Danışan vücut fotoğrafları 6698 sayılı KVKK kapsamında özel nitelikli kişisel veridir. Görüntülemeye
          devam etmeden önce aşağıdaki hususları kabul etmeniz gerekir:
        </p>
        <ul className="space-y-2 text-sm text-text-primary">
          {PLEDGE_POINTS.map((p) => (
            <li key={p} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-gold-dark" />
              {p}
            </li>
          ))}
        </ul>
        <label className="flex cursor-pointer gap-3 rounded-xl bg-bg-surface p-3 text-sm text-text-primary">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#9C7A47]"
          />
          Yukarıdaki taahhütleri okudum; danışan fotoğraflarını yalnızca klinik takip amacıyla
          görüntüleyeceğimi, ekran görüntüsü almayacağımı ve izinsiz paylaşmayacağımı kabul ediyorum.
        </label>
        <ErrorNote error={accept.error} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Vazgeç
          </Button>
          <Button disabled={!checked} loading={accept.isPending} onClick={() => accept.mutate()}>
            Onaylıyorum
          </Button>
        </div>
      </div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs transition ${active ? "border-accent-gold-dark bg-accent-gold-dark text-white" : "border-border-soft bg-offwhite text-text-secondary hover:bg-bg-elevated"}`}
    >
      {children}
    </button>
  );
}

/** Danışan profili: tarih bazlı Ön/Yan/Arka gelişim fotoğrafları ve iki tarih arasında yan yana karşılaştırma. */
export function ClientProgressPhotos({ clientId, clientName }: { clientId: string; clientName: string }) {
  const api = useApi();
  const me = useMe();
  const dietitianName = useDisplayName();
  const obscured = usePageObscured();
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const pledgeRequired = me.data?.photoPledgeRequired === true;

  const photos = useQuery({
    queryKey: ["progressPhotos", clientId],
    enabled: me.isSuccess && !pledgeRequired,
    queryFn: () => api.progressPhotos(clientId),
    // Görüntüleme bağlantıları 10 dk geçerli; süresi dolmadan yenilenir.
    staleTime: 5 * 60_000,
    refetchInterval: 8 * 60_000,
    retry: (n, err) => !(err instanceof ApiError && err.status === 403) && n < 1,
  });
  const serverPledge = photos.error instanceof ApiError && photos.error.code === "PHOTO_PLEDGE_REQUIRED";
  const locked = pledgeRequired || serverPledge;

  const sessions = useMemo<ProgressPhotoSession[]>(() => photos.data?.sessions ?? [], [photos.data]);
  const [selected, setSelected] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  const [angle, setAngle] = useState<PhotoAngle>("FRONT");
  const initial = useMemo(() => defaultComparison(sessions), [sessions]);
  const [before, setBefore] = useState<string | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  useEffect(() => {
    setSelected((s) => (s && sessions.some((x) => x.date === s) ? s : (sessions[0]?.date ?? null)));
    setBefore((b) => (b && sessions.some((x) => x.date === b) ? b : initial.before));
    setAfter((a) => (a && sessions.some((x) => x.date === a) ? a : initial.after));
  }, [sessions, initial]);

  const byDate = new Map(sessions.map((s) => [s.date, s]));
  const wm = (date: string) => watermarkText({ clientName, date, dietitianName });
  const current = selected ? byDate.get(selected) : undefined;
  const asc = [...sessions].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section>
      <SectionTitle
        action={
          !locked && sessions.length >= 2 ? (
            <Button variant="secondary" onClick={() => setCompare((v) => !v)}>
              <Columns2 className="h-4 w-4" /> {compare ? "Tarih Görünümü" : "Yan Yana Karşılaştır"}
            </Button>
          ) : undefined
        }
      >
        Gelişim Fotoğrafları
      </SectionTitle>
      {pledgeOpen && <PledgeModal onClose={() => setPledgeOpen(false)} />}

      {locked ? (
        <EmptyState icon={<Lock className="h-5 w-5" />} title="Gizlilik taahhüdü gerekli">
          <p>
            Danışan vücut fotoğraflarını ilk kez görüntülemeden önce tek seferlik KVKK & Danışan Mahremiyeti
            Taahhütnamesi&apos;ni onaylamanız gerekir.
          </p>
          <Button className="mt-4" onClick={() => setPledgeOpen(true)}>
            <ShieldCheck className="h-4 w-4" /> Taahhütnameyi Görüntüle
          </Button>
        </EmptyState>
      ) : (
        <>
          <ErrorNote error={photos.error} />
          {photos.isLoading && <Bone className="h-64 w-full" />}
          {photos.isSuccess && sessions.length === 0 && (
            <EmptyState icon={<Images className="h-5 w-5" />} title="Henüz gelişim fotoğrafı yok">
              {photos.data.consentActive
                ? "Danışan mobil uygulamadan Önden / Yandan / Arkadan fotoğraf yüklediğinde burada görünecek."
                : "Danışan gelişim fotoğrafları için açık rıza vermedi veya rızasını geri çekti."}
            </EmptyState>
          )}

          {sessions.length > 0 && !compare && current && (
            <div className="card space-y-4 p-6">
              <div className="flex flex-wrap gap-2">
                {sessions.map((s) => (
                  <Chip key={s.date} active={s.date === selected} onClick={() => setSelected(s.date)}>
                    {photoDateLabel(s.date)}
                    {s.label ? ` — ${s.label}` : ""}
                  </Chip>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-4">
                {ANGLES.map((a) => (
                  <figure key={a} className="space-y-1.5">
                    <ProtectedPhoto
                      url={current.photos[a]?.url}
                      alt={`${clientName} — ${ANGLE_LABELS_TR[a]} (${current.date})`}
                      watermark={wm(current.date)}
                      obscured={obscured}
                    />
                    <figcaption className="text-center text-xs text-text-secondary">
                      {ANGLE_LABELS_TR[a]}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          {sessions.length >= 2 && compare && (
            <div className="card space-y-4 p-6">
              <div className="flex flex-wrap items-center gap-2">
                {ANGLES.map((a) => (
                  <Chip key={a} active={a === angle} onClick={() => setAngle(a)}>
                    {ANGLE_LABELS_TR[a]}
                  </Chip>
                ))}
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                {(
                  [
                    ["Önce", before, setBefore],
                    ["Sonra", after, setAfter],
                  ] as const
                ).map(([title, value, set]) => (
                  <div key={title} className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-gold-dark">
                        {title}
                      </span>
                      <select
                        value={value ?? ""}
                        onChange={(e) => set(e.target.value)}
                        className="input max-w-[240px] py-1.5 text-sm"
                        aria-label={`${title} tarihi`}
                      >
                        {asc.map((s) => (
                          <option key={s.date} value={s.date}>
                            {photoDateLabel(s.date)}
                            {s.label ? ` — ${s.label}` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <ProtectedPhoto
                      url={value ? byDate.get(value)?.photos[angle]?.url : undefined}
                      alt={`${clientName} — ${title}`}
                      watermark={value ? wm(value) : ""}
                      obscured={obscured}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          {sessions.length > 0 && (
            <p className="mt-2 text-xs text-text-secondary">
              Görseller 10 dk geçerli özel bağlantılarla açılır; ekran görüntüsü alınması ve paylaşılması
              taahhütname gereği yasaktır.
            </p>
          )}
        </>
      )}
    </section>
  );
}
