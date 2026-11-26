import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";

import { ThemeProvider } from "@mui/material";

import { createAppTheme } from "./theme";

import type { ReactNode } from "react";
import type { ColorMode } from "./tokens";

/** localStorage key; index.html reads it too, to paint the right background before React loads. */
export const COLOR_MODE_STORAGE_KEY = "autotech.colorMode";

const REVEAL_DURATION_MS = 550;

interface ThemeModeContextValue {
  mode: ColorMode;
  /**
   * Switches between light and dark. When given the click position, the new theme
   * is revealed by a circle growing from that point.
   */
  toggleMode: (origin?: { x: number; y: number }) => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

function readInitialMode(): ColorMode {
  try {
    const stored = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Storage can be blocked (private mode, strict settings): fall back to the OS.
  }
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ColorMode>(readInitialMode);
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  useEffect(() => {
    // Native controls and scrollbars follow the mode too.
    document.documentElement.style.colorScheme = mode;
    try {
      window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
    } catch {
      // Not persisting is fine: the mode still applies for this visit.
    }
  }, [mode]);

  const toggleMode = useCallback(
    (origin?: { x: number; y: number }) => {
      const next: ColorMode = mode === "light" ? "dark" : "light";

      // Browsers without View Transitions (or users who asked for less motion)
      // get an instant switch.
      if (!document.startViewTransition || prefersReducedMotion()) {
        setMode(next);
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      // Radius that reaches the farthest corner of the viewport from the origin.
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

      // The browser snapshots the old page, React renders the new theme synchronously,
      // then the new snapshot is revealed with a growing circle.
      const transition = document.startViewTransition(() => {
        flushSync(() => setMode(next));
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
            },
            {
              duration: REVEAL_DURATION_MS,
              easing: "cubic-bezier(0.4, 0, 0.2, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          // A skipped transition still applied the new mode; nothing to animate.
        });
    },
    [mode],
  );

  const value = useMemo(() => ({ mode, toggleMode }), [mode, toggleMode]);

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode(): ThemeModeContextValue {
  const context = useContext(ThemeModeContext);
  if (!context) {
    throw new Error("useThemeMode must be used inside ThemeModeProvider");
  }
  return context;
}
