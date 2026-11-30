import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useTheme } from "@mui/material";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ThemeModeToggle } from "@/components/ThemeModeToggle";

import { COLOR_MODE_STORAGE_KEY, ThemeModeProvider } from "./ThemeModeProvider";

function PaletteMode() {
  const theme = useTheme();
  return <span data-testid="palette-mode">{theme.palette.mode}</span>;
}

function renderWithProvider() {
  return render(
    <ThemeModeProvider>
      <ThemeModeToggle />
      <PaletteMode />
    </ThemeModeProvider>,
  );
}

describe("ThemeModeProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("given no saved preference, when rendered, then starts in light mode", () => {
    renderWithProvider();

    expect(screen.getByTestId("palette-mode")).toHaveTextContent("light");
    expect(screen.getByRole("button", { name: "Activar modo oscuro" })).toBeInTheDocument();
  });

  it("given a saved dark preference, when rendered, then starts in dark mode", () => {
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, "dark");

    renderWithProvider();

    expect(screen.getByTestId("palette-mode")).toHaveTextContent("dark");
    expect(screen.getByRole("button", { name: "Activar modo claro" })).toBeInTheDocument();
  });

  it("given light mode, when clicking the toggle, then switches to dark and saves it", async () => {
    const user = userEvent.setup();
    renderWithProvider();

    await user.click(screen.getByRole("button", { name: "Activar modo oscuro" }));

    expect(screen.getByTestId("palette-mode")).toHaveTextContent("dark");
    expect(window.localStorage.getItem(COLOR_MODE_STORAGE_KEY)).toBe("dark");
  });

  it("given dark mode, when clicking the toggle, then switches back to light", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, "dark");
    renderWithProvider();

    await user.click(screen.getByRole("button", { name: "Activar modo claro" }));

    expect(screen.getByTestId("palette-mode")).toHaveTextContent("light");
    expect(window.localStorage.getItem(COLOR_MODE_STORAGE_KEY)).toBe("light");
  });
});
