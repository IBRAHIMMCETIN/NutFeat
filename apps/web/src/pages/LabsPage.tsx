import { FlaskConical } from "lucide-react";
import { Card, EmptyState, PageHeader } from "../components/ui";

export function LabsPage() {
  return (
    <>
      <PageHeader eyebrow="Tahliller" title="Tahlil Arşivi" />
      <Card className="p-6">
        <EmptyState icon={<FlaskConical className="h-5 w-5" />} title="Tahlil yükleme Faz 3 ile açılıyor">
          Danışanların yüklediği PDF ve görsel tahliller güvenli görüntüleyicide açılacak; yorumunuzu yazıp
          takviye planı tanımlayabileceksiniz.
        </EmptyState>
      </Card>
    </>
  );
}
