import { useState, useEffect, useCallback } from "react";

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
  TextField,
  Button,
  Autocomplete,
  Chip,
  CircularProgress,
  Alert,
  Paper,
  Stack,
  IconButton,
  Tooltip,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import PersonIcon from "@mui/icons-material/Person";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import EngineeringIcon from "@mui/icons-material/Engineering";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import UndoIcon from "@mui/icons-material/Undo";
import LinkIcon from "@mui/icons-material/Link";
import DescriptionIcon from "@mui/icons-material/Description";
import { useNavigate } from "react-router";
import axios from "axios";

import { FormPageLayout } from "@/components/FormPageLayout";
import { FormSection } from "@/components/FormSection";
import { InfoList } from "@/components/InfoList";
import { AppConfirmDialog } from "@/components/AppConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { formatCurrency } from "@/utils/formatCurrency";
import { clientAutocompleteApi } from "@/api/clientAutocomplete";
import { vehiclesApi } from "@/api/vehicles";
import { inspectionsApi } from "@/api/inspections";
import { taxConfigApi } from "@/api/taxConfig";
import { useEstimate } from "@/features/estimates/hooks/useEstimate";
import { AuditHistoryPanel } from "@/features/repair-orders/components/AuditHistoryPanel";
import { ApplyCannedJobDialog } from "@/features/catalog/components/ApplyCannedJobDialog";
import { mergeCannedJobLines } from "@/features/catalog/utils/applyCannedJob";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import { ServicesGrid } from "./ServicesGrid";
import { ProductsGrid } from "./ProductsGrid";
import { EstimateSummary } from "./EstimateSummary";
import { EstimateDecisionDialog } from "./EstimateDecisionDialog";
import { AttachRepairOrderDialog } from "./AttachRepairOrderDialog";
import { describeDecision } from "@/features/estimates/decisionChannel";

import type { ClientAutocompleteResponse } from "@/types/vehicle";
import type { VehicleResponse } from "@/types/vehicle";
import type {
  EstimateServiceItemRequest,
  EstimateProductRequest,
  EstimateRequest,
  StaffDecisionChannel,
} from "@/types/estimate";
import type { InspectionResponse } from "@/features/inspections/types";
import type { RepairOrderStatus } from "@/features/repair-orders/types";

function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err) && err.response?.data) {
    const data = err.response.data;
    if (data.data && typeof data.data === "object") {
      return Object.values(data.data).join(". ");
    }
    if (data.message) return data.message;
  }
  return "Ocurrió un error inesperado";
}

function validateForm(
  services: EstimateServiceItemRequest[],
  products: EstimateProductRequest[],
): string[] {
  const errors: string[] = [];
  if (services.length === 0 && products.length === 0) {
    errors.push("Debés agregar al menos un servicio o un producto");
  }
  services.forEach((svc, i) => {
    if (!svc.serviceName.trim()) {
      errors.push(`Servicio #${i + 1}: el nombre es obligatorio`);
    }
    if (svc.price < 0) {
      errors.push(`Servicio #${i + 1}: el precio no puede ser negativo`);
    }
  });
  products.forEach((prod, i) => {
    if (!prod.productName.trim()) {
      errors.push(`Producto #${i + 1}: el nombre es obligatorio`);
    }
    if (prod.quantity < 1) {
      errors.push(`Producto #${i + 1}: la cantidad debe ser al menos 1`);
    }
    if (prod.unitPrice < 0) {
      errors.push(`Producto #${i + 1}: el precio unitario no puede ser negativo`);
    }
  });
  return errors;
}

interface InspectionIssue {
  id: number;
  name: string;
  status: string;
  comment: string | null;
}

function extractIssuesFromInspections(inspections: InspectionResponse[]): InspectionIssue[] {
  const issues: InspectionIssue[] = [];
  for (const inspection of inspections) {
    for (const group of inspection.groups) {
      for (const item of group.items) {
        if (item.status === "PROBLEMA" || item.status === "REVISAR") {
          issues.push({
            id: item.id,
            name: item.templateItemName,
            status: item.status,
            comment: item.comment,
          });
        }
      }
    }
  }
  return issues;
}

interface RepairOrderClientData {
  id: number;
  firstName: string;
  lastName: string;
  dni: string | null;
}

interface RepairOrderVehicleData {
  id: number;
  plate: string;
  brandName: string | null;
  model: string | null;
  year: number | null;
}

// Terminal statuses where the backend refuses new estimates: the UI refuses earlier
// by disabling "Crear presupuesto" and naming the actual state in the tooltip.
const CREATE_BLOCKED_REASONS: Record<"ENTREGADO" | "CANCELADO", string> = {
  ENTREGADO: "No se puede crear un presupuesto porque la orden de trabajo está entregada.",
  CANCELADO: "No se puede crear un presupuesto porque la orden de trabajo está cancelada.",
};

interface EstimateDetailProps {
  estimateId?: number;
  repairOrderId?: number;
  repairOrderStatus?: RepairOrderStatus;
  reason?: string | null;
  mechanicNotes?: string | null;
  repairOrderClient?: RepairOrderClientData;
  repairOrderVehicle?: RepairOrderVehicleData;
  onBack?: () => void;
}

function ContextSections({
  reason,
  mechanicNotes,
  inspectionIssues,
}: {
  reason?: string | null;
  mechanicNotes?: string | null;
  inspectionIssues: InspectionIssue[];
}) {
  const hasContent = reason || mechanicNotes || inspectionIssues.length > 0;
  if (!hasContent) return null;

  return (
    <>
      {reason && (
        <FormSection
          title="Motivo de consulta"
          icon={<ChatBubbleOutlineIcon sx={{ color: "primary.main", fontSize: 20 }} />}
        >
          <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
            {reason}
          </Typography>
        </FormSection>
      )}

      {mechanicNotes && (
        <FormSection
          title="Observaciones del mecánico"
          icon={<EngineeringIcon sx={{ color: "primary.main", fontSize: 20 }} />}
        >
          <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
            {mechanicNotes}
          </Typography>
        </FormSection>
      )}

      {inspectionIssues.length > 0 && (
        <FormSection
          title="Problemas de inspección"
          icon={<ReportProblemIcon sx={{ color: "warning.main", fontSize: 20 }} />}
          count={inspectionIssues.length}
        >
          <Stack spacing={1}>
              {inspectionIssues.map((issue) => (
                <Box
                  key={issue.id}
                  sx={{
                    display: "flex", gap: 2, alignItems: "center", p: 1.5, borderRadius: 1,
                    bgcolor: issue.status === "PROBLEMA" ? "error.50" : "warning.50",
                    border: 1,
                    borderColor: issue.status === "PROBLEMA" ? "rgba(239,68,68,0.2)" : "rgba(245,158,11,0.2)",
                  }}
                >
                  <Chip
                    label={issue.status}
                    color={issue.status === "PROBLEMA" ? "error" : "warning"}
                    size="small"
                  />
                  <Box>
                    <Typography variant="body2" fontWeight={500}>{issue.name}</Typography>
                    {issue.comment && (
                      <Typography variant="caption" color="text.secondary">
                        {issue.comment}
                      </Typography>
                    )}
                  </Box>
                </Box>
              ))}
          </Stack>
        </FormSection>
      )}
    </>
  );
}

export function EstimateDetail({ estimateId, repairOrderId, repairOrderStatus, reason, mechanicNotes, repairOrderClient, repairOrderVehicle, onBack }: EstimateDetailProps) {
  const navigate = useNavigate();
  const { estimate, allEstimates, noActiveEstimate, loading, error, clearError, createEstimate, updateEstimate, approveEstimate, rejectEstimate, reopenEstimate, refetch } =
    useEstimate(estimateId, repairOrderId);

  const [clients, setClients] = useState<ClientAutocompleteResponse[]>([]);
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientAutocompleteResponse | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleResponse | null>(null);
  const [clientInputValue, setClientInputValue] = useState("");
  const [vehicleInputValue, setVehicleInputValue] = useState("");

  const [services, setServices] = useState<EstimateServiceItemRequest[]>([]);
  const [products, setProducts] = useState<EstimateProductRequest[]>([]);
  const [discountPercentage, setDiscountPercentage] = useState(0);
  const [taxPercentage, setTaxPercentage] = useState(0);
  const [defaultTaxPercentage, setDefaultTaxPercentage] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [reopenDialogOpen, setReopenDialogOpen] = useState(false);
  const [attachDialogOpen, setAttachDialogOpen] = useState(false);
  const [cannedJobDialogOpen, setCannedJobDialogOpen] = useState(false);

  const [inspectionIssues, setInspectionIssues] = useState<InspectionIssue[]>([]);

  const isNew = !estimateId && !repairOrderId;
  const isReadonly = estimate != null && estimate.status !== "PENDIENTE";
  const fromRepairOrder = repairOrderId != null;
  const displayId = estimate?.id ?? estimateId;
  const createBlocked =
    repairOrderStatus === "ENTREGADO" || repairOrderStatus === "CANCELADO";

  // New estimates start with the global IVA; existing estimates keep their stored value
  useEffect(() => {
    if (estimateId) return;
    let cancelled = false;
    taxConfigApi
      .getConfig()
      .then((res) => {
        if (!cancelled) setDefaultTaxPercentage(res.data.data.taxPercentage);
      })
      .catch(() => {
        // non-critical: the tax field stays editable
      });
    return () => { cancelled = true; };
  }, [estimateId]);

  useEffect(() => {
    if (!estimate) setTaxPercentage(defaultTaxPercentage);
  }, [estimate, defaultTaxPercentage]);

  // Fetch inspection issues independently so they're always available
  useEffect(() => {
    if (!repairOrderId) return;
    let cancelled = false;
    const fetchIssues = async () => {
      try {
        const res = await inspectionsApi.getByRepairOrder(repairOrderId);
        if (!cancelled) {
          setInspectionIssues(extractIssuesFromInspections(res.data.data));
        }
      } catch {
        // non-critical
      }
    };
    fetchIssues();
    return () => { cancelled = true; };
  }, [repairOrderId]);

  useEffect(() => {
    if (estimate) {
      setServices(
        estimate.services.map((s) => ({ serviceName: s.serviceName, price: s.price })),
      );
      setProducts(
        estimate.products.map((p) => ({
          productName: p.productName,
          quantity: p.quantity,
          unitPrice: p.unitPrice,
          productId: p.productId ?? null,
        })),
      );
      setDiscountPercentage(estimate.discountPercentage);
      setTaxPercentage(estimate.taxPercentage);

      const nameParts = estimate.clientFullName.split(" ");
      setSelectedClient({
        id: estimate.clientId,
        firstName: nameParts[0] ?? "",
        lastName: nameParts.slice(1).join(" "),
        dni: estimate.clientDni,
        phone: null,
        email: null,
        clientType: null,
      });
      setClientInputValue(estimate.clientFullName);

      if (estimate.vehicleId) {
        setSelectedVehicle({
          id: estimate.vehicleId,
          clientId: estimate.clientId,
          clientFirstName: "",
          clientLastName: "",
          clientDni: null,
          plate: estimate.vehiclePlate,
          chassisNumber: null,
          engineNumber: null,
          brandId: null,
          brandName: estimate.vehicleBrand,
          model: estimate.vehicleModel,
          year: estimate.vehicleYear,
          vehicleTypeId: null,
          vehicleTypeName: null,
          observations: null,
          inRepair: false,
          createdAt: "",
        });
        setVehicleInputValue(
          `${estimate.vehiclePlate}${estimate.vehicleModel ? ` - ${estimate.vehicleModel}` : ""}`,
        );
      }
    }
  }, [estimate]);

  const fetchClients = useCallback(async (query?: string) => {
    try {
      const res = await clientAutocompleteApi.search(query);
      setClients(res.data.data);
    } catch {
      // ignore
    }
  }, []);

  const fetchVehicles = useCallback(async (clientId: number) => {
    try {
      const res = await vehiclesApi.getByClient(clientId);
      setVehicles(res.data.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!fromRepairOrder) {
      fetchClients();
    }
  }, [fetchClients, fromRepairOrder]);

  useEffect(() => {
    if (selectedClient) {
      fetchVehicles(selectedClient.id);
    } else {
      setVehicles([]);
      setSelectedVehicle(null);
      setVehicleInputValue("");
    }
  }, [selectedClient, fetchVehicles]);

  const servicesSubtotal = services.reduce((sum, svc) => sum + (Number(svc.price) || 0), 0);
  const productsSubtotal = products.reduce(
    (sum, prod) => sum + (Number(prod.quantity) || 0) * (Number(prod.unitPrice) || 0),
    0,
  );

  const handleSave = async () => {
    if (!selectedClient || !selectedVehicle) return;

    setApiError(null);
    setFormError(null);

    const validationErrors = validateForm(services, products);
    if (validationErrors.length > 0) {
      setShowErrors(true);
      const nonFieldError = validationErrors.find((e) => e.startsWith("Debés"));
      if (nonFieldError) setFormError(nonFieldError);
      return;
    }
    setShowErrors(false);

    setSaving(true);
    try {
      const data: EstimateRequest = {
        clientId: selectedClient.id,
        vehicleId: selectedVehicle.id,
        repairOrderId: repairOrderId ?? estimate?.repairOrderId ?? null,
        discountPercentage,
        taxPercentage,
        services,
        products,
      };
      if (estimate?.id) {
        await updateEstimate(estimate.id, data);
      } else {
        await createEstimate(data);
      }
      if (!fromRepairOrder) {
        navigate("/presupuestos");
      }
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const [decisionDialog, setDecisionDialog] = useState<"approve" | "reject" | null>(null);

  const handleApprove = () => setDecisionDialog("approve");

  const handleReject = () => setDecisionDialog("reject");

  const handleDecisionConfirm = async (channel: StaffDecisionChannel) => {
    if (!estimate?.id || !decisionDialog) return;
    setApiError(null);
    try {
      if (decisionDialog === "approve") {
        await approveEstimate(estimate.id, channel);
      } else {
        await rejectEstimate(estimate.id, channel);
      }
      setDecisionDialog(null);
      if (!fromRepairOrder) {
        navigate("/presupuestos");
      }
    } catch (err) {
      setDecisionDialog(null);
      setApiError(extractApiError(err));
    }
  };

  const handleReopen = async () => {
    if (!estimate?.id) return;
    setApiError(null);
    try {
      await reopenEstimate(estimate.id);
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setReopenDialogOpen(false);
    }
  };

  const prepareNewEstimate = () => {
    if (repairOrderClient) {
      setSelectedClient({
        id: repairOrderClient.id,
        firstName: repairOrderClient.firstName,
        lastName: repairOrderClient.lastName,
        dni: repairOrderClient.dni,
        phone: null,
        email: null,
        clientType: null,
      });
      setClientInputValue(`${repairOrderClient.firstName} ${repairOrderClient.lastName}`);
    }
    if (repairOrderVehicle) {
      setSelectedVehicle({
        id: repairOrderVehicle.id,
        clientId: repairOrderClient?.id ?? 0,
        clientFirstName: "",
        clientLastName: "",
        clientDni: null,
        plate: repairOrderVehicle.plate,
        chassisNumber: null,
        engineNumber: null,
        brandId: null,
        brandName: repairOrderVehicle.brandName,
        model: repairOrderVehicle.model,
        year: repairOrderVehicle.year,
        vehicleTypeId: null,
        vehicleTypeName: null,
        observations: null,
        inRepair: false,
        createdAt: "",
      });
      setVehicleInputValue(
        `${repairOrderVehicle.plate}${repairOrderVehicle.model ? ` - ${repairOrderVehicle.model}` : ""}`,
      );
    }
    setServices([]);
    setProducts([]);
    setDiscountPercentage(0);
    setTaxPercentage(defaultTaxPercentage);
    clearError();
    setIsCreatingNew(true);
  };

  const rejectedEstimates = allEstimates.filter((e) => e.status === "RECHAZADO");

  // ── Loading state ──
  if (loading && !isNew) {
    return (
      <Stack spacing={3} sx={{ mt: 2 }}>
        <ContextSections reason={reason} mechanicNotes={mechanicNotes} inspectionIssues={inspectionIssues} />
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      </Stack>
    );
  }

  // ── No active estimate (repair order context) ──
  if ((error || noActiveEstimate) && !isNew && !estimate && !isCreatingNew) {
    if (fromRepairOrder) {
      return (
        <Stack spacing={3} sx={{ mt: 2 }}>
          <ContextSections reason={reason} mechanicNotes={mechanicNotes} inspectionIssues={inspectionIssues} />

          {rejectedEstimates.length > 0 && (
            <Box>
              <Alert severity="info" sx={{ mb: 2 }}>
                {rejectedEstimates.length === 1
                  ? "El presupuesto anterior fue rechazado."
                  : `Los ${rejectedEstimates.length} presupuestos anteriores fueron rechazados.`}
                {" "}Puede crear uno nuevo.
              </Alert>
              {rejectedEstimates.map((est) => (
                <Box
                  key={est.id}
                  sx={{
                    display: "flex", alignItems: "center", gap: 2,
                    p: 1.5, mb: 1, border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "grey.50",
                  }}
                >
                  <Chip label="Rechazado" color="error" size="small" />
                  <Box sx={{ flex: 1, display: "flex", alignItems: "baseline", gap: 1, minWidth: 0 }}>
                    <Typography variant="body2">#{est.id} —</Typography>
                    <Typography variant="body2" sx={{ flex: 1, textAlign: "right" }}>
                      {est.total != null ? formatCurrency(est.total) : "—"}
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(est.createdAt).toLocaleDateString("es-AR")}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}

          <EmptyState
            icon={<DescriptionIcon sx={{ color: "text.disabled" }} />}
            title="Todavía no hay presupuesto para esta orden"
            description="Creá un presupuesto para cotizar los servicios y repuestos de esta orden."
          >
            {createBlocked && repairOrderStatus ? (
              // A disabled MUI button emits no pointer events, so the Tooltip must sit on a
              // <span> wrapper; putting it directly on the disabled button never shows.
              // The `disabled` attribute keeps the state perceivable by assistive tech.
              <Tooltip title={CREATE_BLOCKED_REASONS[repairOrderStatus]}>
                <span>
                  <Button variant="contained" disabled>
                    Crear presupuesto
                  </Button>
                </span>
              </Tooltip>
            ) : (
              <Button variant="contained" onClick={prepareNewEstimate}>
                Crear presupuesto
              </Button>
            )}
          </EmptyState>
        </Stack>
      );
    }
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  // ── Main form ──
  const actions = (!isReadonly || (estimate?.id && (estimate.status === "PENDIENTE" || estimate.status === "ACEPTADO"))) && (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        bgcolor: "grey.50",
      }}
    >
      {estimate?.id && estimate.status === "ACEPTADO" && (
        <Button variant="outlined" color="warning" startIcon={<UndoIcon />} onClick={() => setReopenDialogOpen(true)} fullWidth>
          Revisar presupuesto
        </Button>
      )}
      {estimate?.id && estimate.status === "PENDIENTE" && (
        <>
          {/* Gated exactly like the service: only a pending estimate that is not yet
              attached can be linked to an order. Inside a repair order the estimate is
              attached by definition, so the action never appears there. */}
          {!fromRepairOrder && estimate.repairOrderId == null && (
            <Button
              variant="outlined"
              startIcon={<LinkIcon />}
              onClick={() => setAttachDialogOpen(true)}
              fullWidth
            >
              Asociar a una orden de trabajo
            </Button>
          )}
          <Button variant="outlined" color="error" startIcon={<CloseIcon />} onClick={handleReject} fullWidth>
            Rechazar
          </Button>
          <Button variant="contained" color="success" startIcon={<CheckIcon />} onClick={handleApprove} fullWidth>
            Aprobar
          </Button>
        </>
      )}
      {!isReadonly && (
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving || !selectedClient || !selectedVehicle}
          fullWidth
        >
          {saving ? "Guardando..." : "Guardar"}
        </Button>
      )}
    </Paper>
  );

  return (
    <>
      <Stack
        direction="row"
        alignItems="center"
        gap={1.5}
        flexWrap="wrap"
        sx={{ mt: fromRepairOrder ? 2 : 0, pb: 1.5, mb: 2, borderBottom: 1, borderColor: "divider" }}
      >
        {onBack && (
          <IconButton onClick={onBack} size="small" aria-label="Volver" sx={{ ml: -0.5 }}>
            <ArrowBackIcon />
          </IconButton>
        )}
        <Typography variant="h6" noWrap sx={{ fontSize: "1.25rem", fontWeight: 600 }}>
          {displayId ? `Presupuesto #${displayId}` : "Nuevo presupuesto"}
        </Typography>
        {estimate?.status && (
          <Chip
            label={estimate.status === "ACEPTADO" ? "Aprobado" : estimate.status === "RECHAZADO" ? "Rechazado" : "Pendiente"}
            color={
              estimate.status === "ACEPTADO"
                ? "success"
                : estimate.status === "RECHAZADO"
                  ? "error"
                  : "warning"
            }
          />
        )}
        {rejectedEstimates.length > 0 && estimate?.status !== "RECHAZADO" && (
          <Typography variant="caption" color="text.secondary">
            {rejectedEstimates.length} presupuesto{rejectedEstimates.length > 1 ? "s" : ""} rechazado{rejectedEstimates.length > 1 ? "s" : ""} anteriormente
          </Typography>
        )}
      </Stack>

      {estimate && describeDecision(estimate) && (
        <Alert severity={estimate.status === "ACEPTADO" ? "success" : "error"} variant="outlined" sx={{ mb: 2 }}>
          {describeDecision(estimate)}
        </Alert>
      )}

      <EstimateDecisionDialog
        open={decisionDialog !== null}
        decision={decisionDialog ?? "approve"}
        onClose={() => setDecisionDialog(null)}
        onConfirm={handleDecisionConfirm}
      />

      <FormPageLayout
        aside={
          <Stack spacing={2}>
            <EstimateSummary
              servicesSubtotal={servicesSubtotal}
              productsSubtotal={productsSubtotal}
              discountPercentage={discountPercentage}
              taxPercentage={taxPercentage}
              onDiscountChange={setDiscountPercentage}
              onTaxChange={setTaxPercentage}
              readonly={isReadonly}
            />
            {actions}
          </Stack>
        }
      >
        <Stack spacing={3}>
      {apiError && (
        <Alert severity="error" onClose={() => setApiError(null)}>
          {apiError}
        </Alert>
      )}

      {formError && (
        <Alert severity="warning" onClose={() => setFormError(null)}>
          {formError}
        </Alert>
      )}

      {/* Context: always visible */}
      <ContextSections reason={reason} mechanicNotes={mechanicNotes} inspectionIssues={inspectionIssues} />

      {/* Client & Vehicle Section */}
      <FormSection
        title="Cliente y vehículo"
        icon={<PersonIcon sx={{ color: "primary.main", fontSize: 20 }} />}
      >
          <Box display="flex" gap={2} flexWrap="wrap">
            <Autocomplete
              options={clients}
              getOptionLabel={(option) =>
                `${option.firstName} ${option.lastName}${option.dni ? ` (${option.dni})` : ""}`
              }
              value={selectedClient}
              inputValue={clientInputValue}
              onInputChange={(_, value) => {
                const filteredValue = value.replace(/[^a-zA-Z\s\u00C0-\u017F]/g, "");
                setClientInputValue(filteredValue);
                if (filteredValue.length >= 2 || filteredValue.length === 0) fetchClients(filteredValue);
              }}
              onOpen={() => {
                if (clientInputValue.length === 0) fetchClients("");
              }}
              onChange={(_, value) => {
                setSelectedClient(value);
                setSelectedVehicle(null);
                setVehicleInputValue("");
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Cliente"
                  size="small"
                  onBeforeInput={(e) => {
                    const data = (e as unknown as { data: string }).data;
                    if (data && /[0-9]/.test(data)) {
                      e.preventDefault();
                    }
                  }}
                />
              )}
              disabled={isReadonly || fromRepairOrder}
              sx={{ flex: "1 1 260px", minWidth: 0 }}
              isOptionEqualToValue={(option, value) => option.id === value.id}
            />
            <Autocomplete
              options={vehicles}
              getOptionLabel={(option) =>
                `${option.plate}${option.model ? ` - ${option.model}` : ""}`
              }
              value={selectedVehicle}
              inputValue={vehicleInputValue}
              onInputChange={(_, value) => setVehicleInputValue(value)}
              onChange={(_, value) => {
                setSelectedVehicle(value);
                setVehicleInputValue(
                  value ? `${value.plate}${value.model ? ` - ${value.model}` : ""}` : "",
                );
              }}
              renderInput={(params) => (
                <TextField {...params} label="Vehículo" size="small" />
              )}
              disabled={isReadonly || fromRepairOrder || !selectedClient}
              sx={{ flex: "1 1 260px", minWidth: 0 }}
              isOptionEqualToValue={(option, value) => option.id === value.id}
            />
          </Box>

          {(selectedClient || selectedVehicle) && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 3,
                mt: 3,
                pt: 2,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              {selectedClient && (
                <InfoList
                  title="Datos del cliente"
                  icon={<PersonIcon sx={{ fontSize: 16, color: "text.secondary" }} />}
                  items={[
                    { label: "Nombre", value: `${selectedClient.firstName} ${selectedClient.lastName}` },
                    { label: "DNI", value: selectedClient.dni },
                    ...(selectedClient.phone ? [{ label: "Teléfono", value: selectedClient.phone }] : []),
                    ...(selectedClient.email ? [{ label: "Email", value: selectedClient.email }] : []),
                    ...(selectedClient.clientType ? [{ label: "Tipo de cliente", value: selectedClient.clientType }] : []),
                  ]}
                />
              )}
              {selectedVehicle && (
                <InfoList
                  title="Datos del vehículo"
                  icon={<DirectionsCarIcon sx={{ fontSize: 16, color: "text.secondary" }} />}
                  items={[
                    { label: "Patente", value: selectedVehicle.plate },
                    { label: "Marca", value: selectedVehicle.brandName },
                    { label: "Modelo", value: selectedVehicle.model },
                    { label: "Año", value: selectedVehicle.year },
                  ]}
                />
              )}
            </Box>
          )}
      </FormSection>

      {/* Canned job: applies to both grids below, so it sits above them, right-aligned */}
      {!isReadonly && (
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button onClick={() => setCannedJobDialogOpen(true)} startIcon={<LayersOutlinedIcon />} size="small" variant="outlined">
            Insertar paquete
          </Button>
        </Box>
      )}

      {/* Services Grid */}
      <ServicesGrid services={services} onChange={setServices} readonly={isReadonly} showErrors={showErrors} />

      {/* Products Grid */}
      <ProductsGrid products={products} onChange={setProducts} readonly={isReadonly} showErrors={showErrors} />

        </Stack>
      </FormPageLayout>

      <ApplyCannedJobDialog
        open={cannedJobDialogOpen}
        onClose={() => setCannedJobDialogOpen(false)}
        onApply={(applied) => {
          const merged = mergeCannedJobLines(services, products, applied);
          setServices(merged.services);
          setProducts(merged.products);
          setCannedJobDialogOpen(false);
        }}
      />

      {/* Historial de cambios ("quién cambió el monto aprobado"): secundario y plegado,
          para no competir con el formulario. El panel no titula porque el acordeón ya lo hace. */}
      {estimate && (
        <Accordion sx={{ mt: 3 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle2">Historial de cambios</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <AuditHistoryPanel entityType="ESTIMATE" entityId={estimate.id} title={null} />
          </AccordionDetails>
        </Accordion>
      )}

      {estimate && (
        <AttachRepairOrderDialog
          open={attachDialogOpen}
          estimateId={estimate.id}
          clientId={estimate.clientId}
          vehicleId={estimate.vehicleId}
          onClose={() => setAttachDialogOpen(false)}
          onAttached={() => {
            setAttachDialogOpen(false);
            refetch();
          }}
        />
      )}

      <AppConfirmDialog
        open={reopenDialogOpen}
        title="Revisar presupuesto"
        message={
          estimate?.repairOrderId != null
            ? "El presupuesto volverá al estado Pendiente y deberá ser aprobado nuevamente. Solo podrá reabrirse mientras la orden de trabajo no tenga un remito asociado."
            : "El presupuesto volverá al estado Pendiente y deberá ser aprobado nuevamente."
        }
        confirmLabel="Revisar"
        confirmColor="warning"
        onConfirm={handleReopen}
        onCancel={() => setReopenDialogOpen(false)}
      />
    </>
  );
}
