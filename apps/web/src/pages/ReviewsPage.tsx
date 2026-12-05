import { ClipboardCheck } from "lucide-react";
import { Card, EmptyState, PageHeader } from "../components/ui";

export function ReviewsPage() {
  return (
    <>
      <PageHeader eyebrow="Öğün İncelemeleri" title="Bugünkü Öğün İncelemeleri" />
      <Card className="p-6">
        <EmptyState icon={<ClipboardCheck className="h-5 w-5" />} title="Öğün kayıtları Faz 2 ile açılıyor">
          Danışanların yüklediği tabak fotoğrafları, gramajlar ve makro çubukları burada listelenecek; her
          öğünü yorum yazarak veya tek tıkla hızlıca onaylayabileceksiniz.
        </EmptyState>
      </Card>
    </>
  );
}
