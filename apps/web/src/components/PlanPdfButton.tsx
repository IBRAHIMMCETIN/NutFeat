import type { DietPlan } from "@nutfeat/shared";
import { ApiError } from "@nutfeat/shared/client";
import { FileDown } from "lucide-react";
import { useState } from "react";
import { useApi } from "../lib/auth";
import { useBranding } from "../lib/branding";
import { dietPlanDocDefinition, downloadPdf, fileSlug, withClinicLogo } from "../lib/pdf";
import { useToast } from "./Toast";
import { Button } from "./ui";

/**
 * "PDF Diyet Listesi İndir": diyetisyen markalı, yazdırılabilir A4 diyet listesi.
 * Plan verilmezse tıklanınca danışanın aktif planı çekilir (Diyet Planları listesi).
 */
export function PlanPdfButton({
  clientId,
  clientName,
  plan,
  compact = false,
}: {
  clientId: string;
  clientName: string;
  plan?: DietPlan | null;
  compact?: boolean;
}) {
  const api = useApi();
  const toast = useToast();
  const branding = useBranding();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const active = plan ?? (await api.activeDietPlan(clientId));
      await downloadPdf(
        dietPlanDocDefinition({ plan: active, clientName, branding: await withClinicLogo(branding) }),
        `diyet-listesi-${fileSlug(clientName)}.pdf`,
      );
    } catch (err) {
      toast.show(
        "error",
        err instanceof ApiError && err.status === 404
          ? `${clientName} için aktif diyet planı yok.`
          : "PDF oluşturulamadı.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="secondary" onClick={run} loading={busy} title="PDF Diyet Listesi İndir">
      {!busy && <FileDown className="h-4 w-4" />} {compact ? "PDF" : "PDF Diyet Listesi İndir"}
    </Button>
  );
}
