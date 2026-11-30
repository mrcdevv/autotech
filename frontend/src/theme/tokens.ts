export const brand = {
  accent: "#FF7A1A",
  accentHover: "#E96D0F",
  accentDeep: "#B4560F",
  accentInk: "#17181C",
} as const;

export const shell = {
  bg: "#131418",
  hover: "#17181C",
  activeBg: "#1B1D22",
  text: "#9AA0AA",
  textActive: "#ECEDEF",
  icon: "#666C78",
  iconActive: "#ECEDEF",
  divider: "#26282E",
  border: "#3A3E47",
  avatarBg: "#26282E",
  scrollThumb: "#2C2F36",
} as const;

export const surface = {
  canvas: "#F4F2ED",
  base: "#FFFFFF",
  raised: "#FBFAF7",
  sunken: "#EFEDE6",
} as const;

export const border = {
  base: "#E3E0D8",
  strong: "#DEDAD0",
  dashed: "#D3CFC4",
  divider: "#ECE9E1",
} as const;

export const text = {
  primary: "#1D1F24",
  secondary: "#646A75",
  muted: "#4E545E",
  faint: "#9A9E96",
  disabled: "#7B8089",
  placeholder: "#9BA0A8",
} as const;

export const status = {
  warn: { bg: "#F6EBD1", fg: "#7A570E" },
  parts: { bg: "#FBE7D2", fg: "#8A4B12" },
  ok: { bg: "#DFEEE3", fg: "#1E6B41" },
  done: { bg: "#DAEFEB", fg: "#0A5F55" },
  bad: { bg: "#F8E2DC", fg: "#A6371F" },
  info: { bg: "#E2EAF7", fg: "#2C5CB0" },
  testing: { bg: "#EAE4F8", fg: "#4B3390" },
  neutral: { bg: "#EAE8E1", fg: "#4E545E" },
} as const;

export type StatusTone = keyof typeof status;

export const dot = {
  warn: "#C08A14",
  parts: "#D97A1F",
  ok: "#27965A",
  done: "#0E8A7A",
  bad: "#D0452F",
  info: "#3B76D9",
  testing: "#7B5BD6",
  neutral: "#62676F",
} as const;

export const link = {
  base: "#FF7A1A",
  hover: "#FF944D",
} as const;

export const grey = {
  50: "#FBFAF7",
  100: "#F4F2ED",
  200: "#ECE9E1",
  300: "#E3E0D8",
  400: "#D3CFC4",
  500: "#9A9E96",
  600: "#646A75",
  700: "#4E545E",
  800: "#2C2F36",
  900: "#1D1F24",
} as const;

export const radius = {
  xs: 2,
  sm: 4,
  md: 8,
  lg: 14,
} as const;

export const shadow = {
  sheet: "0 10px 34px rgba(0, 0, 0, 0.5)",
  raised: "0 3px 10px rgba(90, 80, 60, 0.12)",
  none: "none",
} as const;

export const font = {
  sans: "'Inter', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

// ---------------------------------------------------------------------------
// Color modes
//
// The named exports above are the light palette. Everything that changes between
// light and dark lives in a ModeTokens set; mode-independent tokens (brand, dot,
// radius, font) are shared. Status dots are mid-tone and read on both backgrounds.
// ---------------------------------------------------------------------------

export type ColorMode = "light" | "dark";

type Shades<T> = { [K in keyof T]: T[K] extends string ? string : Shades<T[K]> };

export interface ModeTokens {
  shell: Shades<typeof shell>;
  surface: Shades<typeof surface>;
  border: Shades<typeof border>;
  text: Shades<typeof text>;
  status: Shades<typeof status>;
  grey: Shades<typeof grey>;
  shadow: Shades<typeof shadow>;
  /** Base color of translucent overlays (hover, skeletons), as "r, g, b". */
  overlayRgb: string;
}

export const lightTokens: ModeTokens = {
  shell,
  surface,
  border,
  text,
  status,
  grey,
  shadow,
  overlayRgb: "29, 31, 36",
};

export const darkTokens: ModeTokens = {
  // The sidebar is already dark; in dark mode it sinks a step further so the
  // content sheet still reads as a separate surface.
  shell: {
    ...shell,
    bg: "#0B0C0E",
    hover: "#121316",
    activeBg: "#17181C",
    divider: "#1E2025",
  },
  surface: {
    canvas: "#121316",
    base: "#1A1B1F",
    raised: "#202227",
    sunken: "#16171A",
  },
  border: {
    base: "#2C2F36",
    strong: "#363A42",
    dashed: "#41454E",
    divider: "#25272D",
  },
  text: {
    primary: "#ECEDEF",
    secondary: "#9AA0AA",
    muted: "#B8BDC6",
    faint: "#6B707A",
    disabled: "#6E737C",
    placeholder: "#6B707A",
  },
  status: {
    warn: { bg: "#3A2E14", fg: "#E8C26A" },
    parts: { bg: "#3D2816", fg: "#F0A868" },
    ok: { bg: "#173826", fg: "#6FCF97" },
    done: { bg: "#123532", fg: "#5ED3C2" },
    bad: { bg: "#401E18", fg: "#F08A74" },
    info: { bg: "#1A2A45", fg: "#8AB4F8" },
    testing: { bg: "#2A2244", fg: "#B9A4F2" },
    neutral: { bg: "#2A2C31", fg: "#B8BDC6" },
  },
  // Inverted scale: low numbers stay "close to the background", high numbers
  // stay "close to the text", so `grey.50` / `grey.900` keep their meaning.
  grey: {
    50: "#202227",
    100: "#1A1B1F",
    200: "#25272D",
    300: "#2C2F36",
    400: "#41454E",
    500: "#6B707A",
    600: "#9AA0AA",
    700: "#B8BDC6",
    800: "#D5D8DE",
    900: "#ECEDEF",
  },
  shadow: {
    sheet: "0 10px 34px rgba(0, 0, 0, 0.6)",
    raised: "0 3px 12px rgba(0, 0, 0, 0.45)",
    none: "none",
  },
  overlayRgb: "255, 255, 255",
};
