import { useParams } from "react-router";

import { PageShell } from "@/components/PageShell";
import { EstimateDetail } from "@/features/estimates/components/EstimateDetail";
import { useGoBack } from "@/hooks/useGoBack";

export default function EstimateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const goBack = useGoBack("/presupuestos");
  const isNew = id === "nuevo";
  const estimateId = isNew ? undefined : Number(id);

  return (
    <PageShell title={isNew ? "Nuevo presupuesto" : `Presupuesto #${id}`}>
      <EstimateDetail estimateId={estimateId} onBack={goBack} />
    </PageShell>
  );
}
