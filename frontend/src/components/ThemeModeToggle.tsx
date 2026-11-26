import { Box, IconButton, Tooltip } from "@mui/material";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";

import { useThemeMode } from "@/theme/ThemeModeProvider";

import type { SxProps, Theme } from "@mui/material";

const ICON_SX: SxProps<Theme> = {
  position: "absolute",
  inset: 0,
  m: "auto",
  fontSize: "1.05rem",
  transition: "transform 450ms cubic-bezier(0.4, 0, 0.2, 1), opacity 300ms ease",
};

/** Light/dark switch. The new theme grows as a circle from the button. */
export function ThemeModeToggle() {
  const { mode, toggleMode } = useThemeMode();
  const isDark = mode === "dark";
  const label = isDark ? "Activar modo claro" : "Activar modo oscuro";

  return (
    <Tooltip title={label}>
      <IconButton
        aria-label={label}
        onClick={(event) => {
          // Start the reveal at the button's center (also right for keyboard clicks,
          // which report no pointer position).
          const rect = event.currentTarget.getBoundingClientRect();
          toggleMode({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
        }}
        sx={{
          width: 32,
          height: 32,
          borderRadius: "4px",
          border: "1px solid",
          borderColor: "grey.400",
          color: "text.secondary",
          "&:hover": { bgcolor: "grey.200", color: "text.primary" },
        }}
      >
        {/* Both icons stay mounted and swap with a turn, so the switch feels physical. */}
        <Box component="span" sx={{ position: "relative", width: 18, height: 18 }}>
          <LightModeOutlinedIcon
            sx={{
              ...ICON_SX,
              opacity: isDark ? 1 : 0,
              transform: isDark ? "rotate(0deg) scale(1)" : "rotate(-90deg) scale(0.5)",
            }}
          />
          <DarkModeOutlinedIcon
            sx={{
              ...ICON_SX,
              opacity: isDark ? 0 : 1,
              transform: isDark ? "rotate(90deg) scale(0.5)" : "rotate(0deg) scale(1)",
            }}
          />
        </Box>
      </IconButton>
    </Tooltip>
  );
}
