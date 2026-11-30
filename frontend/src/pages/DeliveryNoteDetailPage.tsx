import { useParams, useSearchParams } from "react-router";

import { PageShell } from "@/components/PageShell";
import { DeliveryNoteDetail } from "@/features/delivery-notes/components/DeliveryNoteDetail";
import { useGoBack } from "@/hooks/useGoBack";

export default function DeliveryNoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const goBack = useGoBack("/remitos");

  const isNew = id === "nuevo";
  const deliveryNoteId = isNew ? undefined : Number(id);
  const estimateId = searchParams.get("estimateId")
    ? Number(searchParams.get("estimateId"))
    : undefined;

  return (
    <PageShell title={isNew ? "Nuevo remito" : `Remito #${id}`}>
      <DeliveryNoteDetail
        deliveryNoteId={deliveryNoteId}
        estimateId={estimateId}
        onBack={goBack}
      />
    </PageShell>
  );
}
