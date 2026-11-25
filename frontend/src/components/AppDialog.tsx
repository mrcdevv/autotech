import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Slide,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import { forwardRef } from "react";

import type { ReactElement, ReactNode, Ref } from "react";
import type { DialogProps } from "@mui/material";
import type { TransitionProps } from "@mui/material/transitions";
import type { StatusTone } from "@/theme/tokens";

/** Phone dialogs slide up from the bottom edge, like a native bottom sheet. */
const SlideUp = forwardRef(function SlideUp(
  props: TransitionProps & { children: ReactElement },
  ref: Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

interface AppDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
  iconTone?: StatusTone;
  maxWidth?: DialogProps["maxWidth"];
  fullWidth?: boolean;
  className?: string;
}

export function AppDialog({
  open,
  title,
  subtitle,
  onClose,
  children,
  actions,
  icon,
  iconTone,
  maxWidth = "sm",
  fullWidth = true,
  className,
}: AppDialogProps) {
  const iconBoxSx = iconTone
    ? { bgcolor: `status.${iconTone}.bg`, color: `status.${iconTone}.fg` }
    : { bgcolor: "action.selected", color: "primary.main" };

  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down("sm"));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth={fullWidth}
      className={className}
      // Phones get a bottom sheet: as tall as its content (up to most of the screen),
      // so a short choice list does not leave a screen of empty space.
      TransitionComponent={isPhone ? SlideUp : undefined}
      sx={isPhone ? { "& .MuiDialog-container": { alignItems: "flex-end" } } : undefined}
      slotProps={{
        paper: {
          sx: isPhone
            ? {
                m: 0,
                width: "100%",
                maxWidth: "100%",
                maxHeight: "92dvh",
                borderRadius: "16px 16px 0 0",
                border: "none",
                pt: "6px",
                position: "relative",
                // Grab handle, the usual cue that this is a sheet.
                "&::before": {
                  content: '""',
                  position: "absolute",
                  top: 8,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  bgcolor: "grey.300",
                },
              }
            : {
                borderRadius: "16px",
                border: "1px solid",
                borderColor: "divider",
                boxShadow: "0 12px 40px rgba(29, 31, 36, 0.12)",
              },
        },
      }}
    >
      <DialogTitle
        sx={{
          p: { xs: "16px 16px 8px", sm: "22px 24px 8px" },
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: "10px",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ...iconBoxSx,
            }}
          >
            {icon ?? <SettingsOutlinedIcon sx={{ fontSize: "1.25rem" }} />}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h4" sx={{ color: "text.primary" }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" sx={{ color: "text.secondary", mt: "2px" }}>
                {subtitle}
              </Typography>
            )}
          </Box>
        </Stack>
        <IconButton onClick={onClose} size="small" aria-label="Cerrar" sx={{ color: "text.secondary", mt: -0.25 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      {/* `!important` needed: MUI's DialogContent has a `.MuiDialogTitle-root + &` rule
          that forces `padding-top: 0` with higher specificity than `sx`, which clipped
          the floating label of the first field against the header. */}
      <DialogContent sx={{ px: { xs: "16px", sm: "24px" }, pt: "20px !important" }}>{children}</DialogContent>
      {actions && (
        <DialogActions
          sx={{
            px: { xs: "16px", sm: "24px" },
            pt: "20px",
            // Clear the home indicator on phones with gesture navigation.
            pb: { xs: "calc(16px + env(safe-area-inset-bottom))", sm: "22px" },
            gap: 1.5,
            flexWrap: "wrap",
            // Keep the actions reachable while the content scrolls on full-screen phones.
            borderTopStyle: "solid",
            borderTopWidth: { xs: 1, sm: 0 },
            borderTopColor: "divider",
          }}
        >
          {actions}
        </DialogActions>
      )}
    </Dialog>
  );
}
