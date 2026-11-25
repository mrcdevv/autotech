import { useMediaQuery, useTheme } from "@mui/material";

/**
 * Whether the main navigation should be a slide-in drawer opened from the top bar.
 *
 * True on narrow screens, and on touch-only devices of any width (tablets): the
 * desktop rail only expands on hover, which a touch screen cannot trigger.
 */
export function useDrawerNavigation(): boolean {
  const theme = useTheme();
  const isNarrow = useMediaQuery(theme.breakpoints.down("md"));
  const isTouchOnly = useMediaQuery("(hover: none) and (pointer: coarse)");
  return isNarrow || isTouchOnly;
}
