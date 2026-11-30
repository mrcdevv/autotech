import { IconButton, Tooltip } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ReceiptIcon from "@mui/icons-material/Receipt";

import { AppDataGrid } from "@/components/AppDataGrid";
import { MonoText } from "@/components/MonoText";
import { moneyColumn } from "@/utils/gridColumns";
import { StatusBadge } from "@/components/StatusBadge";

import type { GridColDef } from "@mui/x-data-grid";
import type { EstimateResponse } from "@/types/estimate";

interface EstimateListProps {
  rows: EstimateResponse[];
  loading: boolean;
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick: (id: number) => void;
  onDelete?: (id: number) => void;
  onDeliveryNote?: (id: number) => void;
}

export function EstimateList({
  rows,
  loading,
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onRowClick,
  onDelete,
  onDeliveryNote,
}: EstimateListProps) {
  const columns: GridColDef[] = [
    {
      field: "createdAt",
      headerName: "Fecha de creación",
      flex: 1,
      minWidth: 170,
      valueFormatter: (value: string) => new Date(value).toLocaleDateString("es-AR"),
    },
    { field: "clientFullName", headerName: "Cliente", flex: 1.4, minWidth: 190 },
    {
      field: "vehiclePlate",
      headerName: "Patente",
      flex: 0.75,
      minWidth: 120,
      renderCell: (params) => <MonoText>{params.value ?? "—"}</MonoText>,
    },
    { field: "vehicleModel", headerName: "Modelo", flex: 0.9, minWidth: 150 },
    {
      field: "status",
      headerName: "Estado",
      flex: 0.8,
      minWidth: 140,
      renderCell: (params) => {
        const tone =
          params.value === "ACEPTADO" ? "ok" : params.value === "RECHAZADO" ? "bad" : "warn";
        const label =
          params.value === "ACEPTADO"
            ? "Aceptado"
            : params.value === "RECHAZADO"
              ? "Rechazado"
              : "Pendiente";
        return <StatusBadge label={label} tone={tone} />;
      },
    },
    {
      field: "repairOrderId",
      headerName: "Orden de trabajo",
      flex: 1,
      minWidth: 160,
      renderCell: (params) => (
        <MonoText>{params.value != null ? `#${params.value}` : "—"}</MonoText>
      ),
    },
    moneyColumn({
      field: "total",
      headerName: "Total",
      overrides: { flex: 0.75, minWidth: 120 },
    }),
    {
      field: "actions",
      headerName: "Acciones",
      width: 180,
      sortable: false,
      renderCell: (params) => (
        <>
          <IconButton
            onClick={(e) => {
              e.stopPropagation();
              onRowClick(params.row.id);
            }}
            size="small"
          >
            <VisibilityIcon />
          </IconButton>
          {onDelete && (
            <IconButton
              onClick={(e) => {
                e.stopPropagation();
                onDelete(params.row.id);
              }}
              color="error"
              size="small"
            >
              <DeleteIcon />
            </IconButton>
          )}
          {onDeliveryNote && (
            <Tooltip
              title={
                params.row.status !== "ACEPTADO"
                  ? "Solo se pueden remitor presupuestos aceptados"
                  : "Remitor"
              }
            >
              <span>
                <IconButton
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeliveryNote(params.row.id);
                  }}
                  size="small"
                  disabled={params.row.status !== "ACEPTADO"}
                  color="primary"
                >
                  <ReceiptIcon />
                </IconButton>
              </span>
            </Tooltip>
          )}
        </>
      ),
    },
  ];

  return (
    <AppDataGrid
      showColumnsFrom={{ createdAt: "sm", vehiclePlate: "sm", vehicleModel: "md", repairOrderId: "lg" }}
      rows={rows}
      columns={columns}
      loading={loading}
      rowCount={totalCount}
      paginationMode="server"
      paginationModel={{ page, pageSize }}
      onPaginationModelChange={(model) => {
        onPageChange(model.page);
        onPageSizeChange(model.pageSize);
      }}
      pageSizeOptions={[12, 24, 48]}
      onRowClick={(params) => onRowClick(params.row.id)}
      emptyMessage="No se encuentra cargado un presupuesto con esos datos."
    />
  );
}
