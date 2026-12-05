import { LAB_STATUS_LABELS_TR, type ReviewStatus } from "@nutfeat/shared";
import type { LabQueueItem, LabResultView } from "@nutfeat/shared/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Eye, FileText, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useApi } from "../lib/auth";
import { fmtDateLong } from "../lib/format";
import { Avatar, Button, ErrorNote } from "./ui";

const STATUS_TONE: Record<ReviewStatus, string> = {
  PENDING_REVIEW: "bg-status-warning/15 text-status-warning",
  REVIEWED: "bg-status-success/15 text-status-success",
  NEEDS_REVISION: "bg-status-danger/15 text-status-danger",
};

export function LabStatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_TONE[status]}`}>
      {LAB_STATUS_LABELS_TR[status]}
    </span>
  );
}

/** Tahlil önizleyici: PDF tarayıcının yerleşik görüntüleyicisinde, görseller tam boyutta (URL 5 dk geçerli). */
function PreviewModal({ lab, onClose }: { lab: LabResultView; onClose: () => void }) {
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
        aria-label={lab.title}
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-offwhite shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <p className="font-serif text-lg">{lab.title}</p>
          <div className="flex items-center gap-2">
            {lab.fileUrl && (
              <a
                href={lab.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm text-accent-gold-dark hover:bg-bg-elevated"
              >
                <Download className="h-4 w-4" /> İndir
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="rounded-full p-1.5 hover:bg-bg-elevated"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto bg-bg-canvas">
          {!lab.fileUrl ? (
            <p className="p-6 text-sm text-text-secondary">Dosya bağlantısı oluşturulamadı.</p>
          ) : lab.mimeType === "application/pdf" ? (
            <iframe title={lab.title} src={lab.fileUrl} className="h-full w-full" />
          ) : (
            <img src={lab.fileUrl} alt={lab.title} className="mx-auto max-h-full object-contain" />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Tahlil kartı: önizleme/indirme, durum güncelleme ve danışana özel değerlendirme notu.
 * Not ve durum danışanın mobil Tahlil ekranında ve bildirim merkezinde görünür.
 */
export function LabReviewCard({
  lab,
  showClient = false,
}: {
  lab: LabQueueItem | LabResultView;
  showClient?: boolean;
}) {
  const api = useApi();
  const qc = useQueryClient();
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState<ReviewStatus>(
    lab.status === "PENDING_REVIEW" ? "REVIEWED" : lab.status,
  );
  const [comment, setComment] = useState(lab.dietitianComment ?? "");
  const client = "clientName" in lab ? lab : null;

  const save = useMutation({
    mutationFn: () =>
      api.reviewLabResult(lab.clientId, lab.labId, {
        testDate: lab.testDate,
        status,
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["labs"] });
      void qc.invalidateQueries({ queryKey: ["clientLabs", lab.clientId] });
    },
  });

  return (
    <article className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start gap-4">
        {showClient && client && (
          <Link to={`/clients/${lab.clientId}`} className="flex items-center gap-3">
            <Avatar name={client.clientName || "?"} src={client.clientAvatarUrl} />
            <span className="font-medium text-text-primary">{client.clientName}</span>
          </Link>
        )}
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-elevated text-accent-gold-dark ring-1 ring-border-soft">
            <FileText className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-serif text-lg leading-tight text-text-primary">{lab.title}</p>
            <p className="text-xs text-text-secondary">
              Tahlil tarihi: {fmtDateLong(lab.testDate)} ·{" "}
              {lab.mimeType === "application/pdf" ? "PDF" : "Görsel"}
            </p>
          </div>
        </div>
        <LabStatusBadge status={lab.status} />
      </div>
      {lab.clientNote && (
        <p className="rounded-xl bg-bg-surface px-3.5 py-2.5 text-sm text-text-secondary ring-1 ring-border-soft">
          <span className="font-medium text-text-primary">Danışan notu:</span> {lab.clientNote}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setPreview(true)} disabled={!lab.fileUrl}>
          <Eye className="h-4 w-4" /> Önizle
        </Button>
        {lab.fileUrl && (
          <a
            href={lab.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm text-text-secondary hover:bg-bg-elevated"
          >
            <Download className="h-4 w-4" /> İndir
          </a>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-[200px_1fr_auto] md:items-end">
        <label className="block">
          <span className="label">Durum</span>
          <select
            className="input"
            value={status}
            onChange={(e) => setStatus(e.target.value as ReviewStatus)}
          >
            {(Object.keys(LAB_STATUS_LABELS_TR) as ReviewStatus[]).map((s) => (
              <option key={s} value={s}>
                {LAB_STATUS_LABELS_TR[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Değerlendirme notu (danışan görür)</span>
          <textarea
            className="input min-h-[44px]"
            rows={2}
            maxLength={2000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Örn. B12 ve D vitamini düşük; takviyeye başlayalım, 3 ay sonra kontrol."
          />
        </label>
        <Button onClick={() => save.mutate()} loading={save.isPending}>
          Kaydet
        </Button>
      </div>
      {save.isSuccess && (
        <p className="text-sm text-status-success">Değerlendirme kaydedildi ve danışana iletildi.</p>
      )}
      <ErrorNote error={save.error} />
      {preview && <PreviewModal lab={lab} onClose={() => setPreview(false)} />}
    </article>
  );
}
