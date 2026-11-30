import { useState } from "react";

import {
  Box,
  Button,
  List,
  ListItem,
  ListItemText,
  IconButton,
  TextField,
  CircularProgress,
  Alert,
  Snackbar,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";

import { AppConfirmDialog } from "@/components/AppConfirmDialog";
import { AppDialog } from "@/components/AppDialog";
import { PageShell } from "@/components/PageShell";
import { PageToolbar } from "@/components/PageToolbar";
import { useCommonProblems } from "@/features/inspections/useCommonProblems";
import { commonProblemsApi } from "@/api/inspections";

import type { CommonProblemResponse } from "@/features/inspections/types";

export default function CommonProblemsPage() {
  const { problems, loading, error, refetch } = useCommonProblems();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedProblem, setSelectedProblem] = useState<CommonProblemResponse | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [description, setDescription] = useState("");
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });

  const showSnackbar = (message: string, severity: "success" | "error") => {
    setSnackbar({ open: true, message, severity });
  };

  const openCreateDialog = () => {
    setSelectedProblem(null);
    setDescription("");
    setDialogOpen(true);
  };

  const openEditDialog = (problem: CommonProblemResponse) => {
    setSelectedProblem(problem);
    setDescription(problem.description);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setSelectedProblem(null);
    setDescription("");
  };

  const handleSave = async () => {
    if (!description.trim()) return;
    try {
      if (selectedProblem) {
        await commonProblemsApi.update(selectedProblem.id, { description: description.trim() });
        showSnackbar("Problema común actualizado", "success");
      } else {
        await commonProblemsApi.create({ description: description.trim() });
        showSnackbar("Problema común creado", "success");
      }
      closeDialog();
      refetch();
    } catch {
      showSnackbar("Error al guardar el problema común", "error");
    }
  };

  const handleDeleteClick = (id: number) => {
    setDeletingId(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deletingId === null) return;
    try {
      await commonProblemsApi.delete(deletingId);
      showSnackbar("Problema común eliminado", "success");
      refetch();
    } catch {
      showSnackbar("Error al eliminar el problema común", "error");
    } finally {
      setDeleteDialogOpen(false);
      setDeletingId(null);
    }
  };

  return (
    <PageShell title="Problemas comunes">
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <PageToolbar
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateDialog}>
            Nuevo problema
          </Button>
        }
      />

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && problems.length === 0 && (
        <Box sx={{ mt: 4, textAlign: "center", color: "text.secondary" }}>
          No hay problemas comunes registrados.
        </Box>
      )}

      <List>
        {problems.map((problem) => (
          // Actions sit in the row's flow rather than in `secondaryAction`, whose absolute
          // positioning reserves room for one button only and overlapped long descriptions.
          <ListItem key={problem.id} sx={{ gap: 1, px: { xs: 0, sm: 2 } }}>
            <ListItemText primary={problem.description} sx={{ minWidth: 0 }} />
            <Box sx={{ display: "flex", flexShrink: 0 }}>
              <IconButton onClick={() => openEditDialog(problem)} title="Editar" aria-label="Editar">
                <EditIcon />
              </IconButton>
              <IconButton onClick={() => handleDeleteClick(problem.id)} color="error" title="Eliminar" aria-label="Eliminar">
                <DeleteIcon />
              </IconButton>
            </Box>
          </ListItem>
        ))}
      </List>

      <AppDialog
        open={dialogOpen}
        onClose={closeDialog}
        title={selectedProblem ? "Editar problema" : "Nuevo problema"}
        icon={<ReportProblemOutlinedIcon sx={{ fontSize: "1.25rem" }} />}
        actions={
          <>
            <Button onClick={closeDialog} color="inherit">
              Cancelar
            </Button>
            <Button variant="contained" onClick={handleSave} disabled={!description.trim()}>
              Guardar
            </Button>
          </>
        }
      >
        <TextField
          label="Descripción"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          multiline
          rows={3}
          fullWidth
          sx={{ mt: 1 }}
        />
      </AppDialog>

      <AppConfirmDialog
        open={deleteDialogOpen}
        title="Eliminar problema común"
        message="¿Está seguro de que desea eliminar este problema común? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </PageShell>
  );
}
