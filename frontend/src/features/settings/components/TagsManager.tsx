import { useState } from "react";

import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  TextField,
  Tooltip,
  Typography,
  Alert,
  Snackbar,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CheckIcon from "@mui/icons-material/Check";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";

import { AppDialog } from "@/components/AppDialog";
import { tagsApi } from "@/api/tags";
import { useTags } from "@/features/settings/hooks/useTags";

import type { TagResponse } from "@/types/appointment";
import type { TagRequest } from "@/api/tags";
import type { ApiResponse } from "@/types/api";

export function TagsManager() {
  const { tags, loading, refetch } = useTags();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<TagResponse | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("");
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });

  const showSnackbar = (message: string, severity: "success" | "error") => {
    setSnackbar({ open: true, message, severity });
  };

  const openCreateDialog = () => {
    setSelectedTag(null);
    setName("");
    setColor("");
    setDialogOpen(true);
  };

  const openEditDialog = (tag: TagResponse) => {
    setSelectedTag(tag);
    setName(tag.name);
    setColor(tag.color ?? "");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      const request: TagRequest = { name, color: color || null };
      if (selectedTag) {
        await tagsApi.update(selectedTag.id, request);
        showSnackbar("Etiqueta actualizada", "success");
      } else {
        await tagsApi.create(request);
        showSnackbar("Etiqueta creada", "success");
      }
      setDialogOpen(false);
      refetch();
    } catch (err) {
      const error = err as { response?: { data?: ApiResponse<unknown> } };
      const message = error.response?.data?.message ?? "Error al guardar la etiqueta";
      showSnackbar(message, "error");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await tagsApi.delete(id);
      showSnackbar("Etiqueta eliminada", "success");
      refetch();
    } catch {
      showSnackbar("Error al eliminar la etiqueta", "error");
    }
  };

  return (
    <Box>
      <Button variant="outlined" startIcon={<AddIcon />} onClick={openCreateDialog} sx={{ mb: 2 }}>
        Nueva etiqueta
      </Button>

      {loading && <CircularProgress />}

      <List>
        {tags.map((tag) => (
          // Actions sit in the row's flow rather than in `secondaryAction`, whose absolute
          // positioning reserves room for one button only and overlapped long names.
          <ListItem key={tag.id} sx={{ gap: 1, px: { xs: 0, sm: 2 } }}>
            <ListItemIcon sx={{ minWidth: 36 }}>
              <Box sx={{ width: 20, height: 20, borderRadius: "50%", bgcolor: tag.color ?? "grey.400" }} />
            </ListItemIcon>
            <ListItemText primary={tag.name} sx={{ minWidth: 0 }} />
            <Box sx={{ display: "flex", flexShrink: 0 }}>
              <IconButton aria-label="Editar etiqueta" onClick={() => openEditDialog(tag)}>
                <EditIcon />
              </IconButton>
              <IconButton aria-label="Eliminar etiqueta" onClick={() => handleDelete(tag.id)} color="error">
                <DeleteIcon />
              </IconButton>
            </Box>
          </ListItem>
        ))}
      </List>

      {!loading && tags.length === 0 && (
        <Typography color="text.secondary">No hay etiquetas creadas</Typography>
      )}

      <AppDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="xs"
        title={selectedTag ? "Editar etiqueta" : "Nueva etiqueta"}
        icon={<LocalOfferOutlinedIcon sx={{ fontSize: "1.25rem" }} />}
        actions={
          <>
            <Button onClick={() => setDialogOpen(false)} color="inherit">Cancelar</Button>
            <Button variant="contained" onClick={handleSave} disabled={!name.trim()}>
              Guardar
            </Button>
          </>
        }
      >
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <TextField label="Nombre" value={name} onChange={(e) => setName(e.target.value)} required fullWidth />
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Color
              </Typography>
              <ColorPicker value={color} onChange={setColor} />
            </Box>
          </Stack>
      </AppDialog>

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
    </Box>
  );
}

const PRESET_COLORS = [
  "#1a73e8", "#4285f4", "#039be5", "#00897b", "#0097a7",
  "#43a047", "#7cb342", "#c0ca33", "#f9a825", "#fb8c00",
  "#f4511e", "#e53935", "#d81b60", "#8e24aa", "#5e35b1",
  "#3949ab", "#546e7a", "#6d4c41", "#757575", "#000000",
];

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [showCustom, setShowCustom] = useState(false);
  const isPreset = PRESET_COLORS.includes(value);

  return (
    <Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
        {PRESET_COLORS.map((c) => (
          <Tooltip key={c} title={c} arrow>
            <Box
              onClick={() => {
                onChange(c);
                setShowCustom(false);
              }}
              sx={{
                width: 32,
                height: 32,
                borderRadius: 1,
                bgcolor: c,
                cursor: "pointer",
                border: 2,
                borderColor: value === c ? "primary.main" : "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "border-color 0.15s, transform 0.15s",
                "&:hover": { transform: "scale(1.1)" },
              }}
            >
              {value === c && <CheckIcon sx={{ color: "#fff", fontSize: 18 }} />}
            </Box>
          </Tooltip>
        ))}
      </Box>
      <Button
        size="small"
        sx={{ mt: 1.5, textTransform: "none" }}
        onClick={() => setShowCustom(!showCustom)}
      >
        {showCustom ? "Ocultar personalizado" : "Color personalizado"}
      </Button>
      {showCustom && (
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 1 }}>
          <input
            type="color"
            value={value || "#1a73e8"}
            onChange={(e) => onChange(e.target.value)}
            style={{ width: 40, height: 40, border: "none", cursor: "pointer", background: "none", padding: 0 }}
          />
          <TextField
            size="small"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="#FF5733"
            sx={{ width: 140 }}
            slotProps={{
              input: {
                startAdornment: value && !isPreset ? (
                  <InputAdornment position="start">
                    <Box sx={{ width: 18, height: 18, borderRadius: "50%", bgcolor: value }} />
                  </InputAdornment>
                ) : null,
              },
            }}
          />
        </Stack>
      )}
    </Box>
  );
}
