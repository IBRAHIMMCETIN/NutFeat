import { useQuery } from "@tanstack/react-query";
import { Apple, FlaskConical, Stethoscope, Users, UtensilsCrossed } from "lucide-react";
import { KpiCard } from "../../components/KpiCard";
import { KpiSkeleton } from "../../components/Skeleton";
import { ErrorNote, PageHeader } from "../../components/ui";
import { useApi } from "../../lib/auth";
import { fmtDateLong, fmtInt } from "../../lib/format";

/** Sistem özeti: diyetisyen, aktif danışan, bugünkü öğün/tahlil ve katalog sayıları (sağlık verisi içermez). */
export function AdminOverviewPage() {
  const api = useApi();
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => api.adminOverview(),
    refetchInterval: 120_000,
  });
  return (
    <>
      <PageHeader eyebrow={data ? fmtDateLong(data.date) : "Sistem Özeti"} title="Platform Genel Bakış" />
      <ErrorNote error={error} />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {isLoading || !data ? (
          Array.from({ length: 6 }, (_, i) => <KpiSkeleton key={i} />)
        ) : (
          <>
            <KpiCard
              label="Toplam Diyetisyen"
              value={fmtInt(data.dietitiansCount)}
              icon={Stethoscope}
              hint={`${fmtInt(data.activeDietitiansCount)} aktif hesap`}
            />
            <KpiCard
              label="Aktif Danışan"
              value={fmtInt(data.activeClientsCount)}
              icon={Users}
              hint="KVKK onayı verilmiş"
            />
            <KpiCard
              label="Bugünkü Öğün"
              value={fmtInt(data.mealsToday)}
              icon={UtensilsCrossed}
              hint="Kaydedilen öğün sayısı"
            />
            <KpiCard
              label="Bugünkü Tahlil"
              value={fmtInt(data.labsToday)}
              icon={FlaskConical}
              hint="Yüklenen tahlil sayısı"
            />
            <KpiCard
              label="Bekleyen Tahlil"
              value={fmtInt(data.pendingLabs)}
              icon={FlaskConical}
              hint="Değerlendirme bekliyor"
            />
            <KpiCard
              label="Katalog"
              value={fmtInt(data.catalogFoodsCount)}
              icon={Apple}
              hint="Aktif global besin"
            />
          </>
        )}
      </div>
    </>
  );
}
