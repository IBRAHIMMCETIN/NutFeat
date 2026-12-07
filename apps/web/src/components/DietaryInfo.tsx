import {
  ALLERGEN_LABELS_TR,
  DIETARY_PREFERENCE_LABELS_TR,
  DIETARY_STANDARD_LABEL_TR,
  hasDietaryInfo,
  type ClientProfile,
  type DietaryConflict,
} from "@nutfeat/shared";
import { AlertTriangle, Leaf, Info, Ban } from "lucide-react";
import type { ReactNode } from "react";
import { Card, SectionTitle } from "./ui";

type DietaryClient = Pick<
  ClientProfile,
  "dietaryPreferences" | "allergens" | "dislikedFoods" | "dietaryNotes"
>;

function NotSpecified() {
  return <span className="text-sm text-text-secondary/80">Belirtilmedi</span>;
}

function Row({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-text-secondary">
        {icon}
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

export function AllergenBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-status-danger/40 bg-status-danger/10 px-2.5 py-1 text-xs font-semibold text-status-danger">
      <AlertTriangle className="h-3 w-3" aria-hidden />
      {label}
    </span>
  );
}

function StyleBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-accent-gold/50 bg-champagne px-2.5 py-1 text-xs font-medium text-accent-gold-dark">
      {label}
    </span>
  );
}

function DislikedBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-hairline bg-offwhite px-2.5 py-1 text-xs text-text-primary">
      {label}
    </span>
  );
}

const styleLabels = (c: DietaryClient): string[] =>
  (c.dietaryPreferences ?? []).map((p) => DIETARY_PREFERENCE_LABELS_TR[p]);

/**
 * Danışan profili sağ sütunu: Beslenme Tarzı, Alerjenler (dikkat çekici rozet), Tüketmediği Besinler ve not.
 * Danışan henüz seçim yapmadıysa her satır sade "Belirtilmedi" gösterir.
 */
export function DietaryProfileCard({ client }: { client: DietaryClient }) {
  const styles = styleLabels(client);
  const allergens = client.allergens ?? [];
  const disliked = client.dislikedFoods ?? [];
  return (
    <Card className="p-6">
      <SectionTitle>Beslenme Tercihleri & Alerjenler</SectionTitle>
      <div className="space-y-4">
        <Row
          label="Alerjenler"
          icon={<AlertTriangle className="h-3.5 w-3.5 text-status-danger" aria-hidden />}
        >
          {allergens.length ? (
            allergens.map((a) => <AllergenBadge key={a} label={ALLERGEN_LABELS_TR[a]} />)
          ) : (
            <NotSpecified />
          )}
        </Row>
        <Row label="Beslenme tarzı" icon={<Leaf className="h-3.5 w-3.5 text-accent-gold-dark" aria-hidden />}>
          {styles.length ? (
            styles.map((s) => <StyleBadge key={s} label={s} />)
          ) : client.dietaryPreferences ? (
            <StyleBadge label={DIETARY_STANDARD_LABEL_TR} />
          ) : (
            <NotSpecified />
          )}
        </Row>
        <Row
          label="Tüketmediği besinler"
          icon={<Ban className="h-3.5 w-3.5 text-text-secondary" aria-hidden />}
        >
          {disliked.length ? disliked.map((f) => <DislikedBadge key={f} label={f} />) : <NotSpecified />}
        </Row>
        {client.dietaryNotes && (
          <p className="rounded-xl bg-bg-surface px-3 py-2 text-sm text-text-secondary">
            <span className="font-medium text-text-primary">Not: </span>
            {client.dietaryNotes}
          </p>
        )}
      </div>
    </Card>
  );
}

/** Diyet planı editörünün üstündeki kompakt bilgi şeridi. */
export function DietaryAlertStrip({ client }: { client: DietaryClient }) {
  const allergens = client.allergens ?? [];
  const styles = styleLabels(client);
  const disliked = client.dislikedFoods ?? [];
  if (!hasDietaryInfo(client)) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-hairline bg-offwhite px-4 py-3 text-sm text-text-secondary">
        <Info className="h-4 w-4 shrink-0 text-accent-gold" aria-hidden />
        Danışan beslenme tercihi, alerjen veya tüketmediği besin belirtmedi.
      </div>
    );
  }
  return (
    <div
      role="note"
      aria-label="Danışanın beslenme tercihleri ve alerjenleri"
      className={`space-y-2 rounded-2xl border px-4 py-3 ${allergens.length ? "border-status-danger/40 bg-status-danger/5" : "border-accent-gold/40 bg-champagne/60"}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="flex items-center gap-1.5 font-medium text-text-primary">
          <AlertTriangle
            className={`h-4 w-4 ${allergens.length ? "text-status-danger" : "text-accent-gold-dark"}`}
            aria-hidden
          />
          Liste yazarken dikkat:
        </span>
        {allergens.length > 0 && (
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-text-secondary">Alerjen</span>
            {allergens.map((a) => (
              <AllergenBadge key={a} label={ALLERGEN_LABELS_TR[a]} />
            ))}
          </span>
        )}
        {styles.length > 0 && (
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-text-secondary">Tarz</span>
            {styles.map((s) => (
              <StyleBadge key={s} label={s} />
            ))}
          </span>
        )}
        {disliked.length > 0 && (
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-text-secondary">Tüketmiyor</span>
            {disliked.map((f) => (
              <DislikedBadge key={f} label={f} />
            ))}
          </span>
        )}
      </div>
      {client.dietaryNotes && <p className="text-xs text-text-secondary">Not: {client.dietaryNotes}</p>}
    </div>
  );
}

/** Plan kalemindeki besin danışanın profiliyle çakışıyorsa nazik klinik uyarı rozeti (engellemez). */
export function DietaryConflictBadge({ conflicts }: { conflicts: DietaryConflict[] }) {
  if (conflicts.length === 0) return null;
  const allergen = conflicts.some((c) => c.kind === "ALLERGEN");
  const title = conflicts.map((c) => c.message).join("\n");
  const label = allergen
    ? `Alerjen: ${conflicts
        .filter((c) => c.kind === "ALLERGEN")
        .map((c) => c.label)
        .join(", ")}`
    : conflicts[0]!.kind === "DISLIKED"
      ? "Danışan tüketmiyor"
      : `${conflicts[0]!.label} değil`;
  return (
    <span
      title={title}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${allergen ? "border-status-danger/40 bg-status-danger/10 text-status-danger" : "border-status-warning/40 bg-status-warning/10 text-status-warning"}`}
    >
      <AlertTriangle className="h-3 w-3" aria-hidden />
      {label}
      {conflicts.length > 1 && <span className="opacity-70">+{conflicts.length - 1}</span>}
    </span>
  );
}
