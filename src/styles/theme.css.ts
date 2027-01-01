import { createGlobalTheme } from "@vanilla-extract/css";

const colorPalette = {
  background: "#020617",
  /** Panels, dialogs. */
  surface: "#0b1221",
  /** Form fields, quiet buttons, menus: one step above the panels. */
  field: "#131c30",
  hover: "#1b2640",
  /** The chosen option of a switch or a tab list. */
  selected: "#2a3752",
  border: "#1c263b",
  textPrimary: "#e5e7eb",
  textSecondary: "#9ca3af",
  accent: "#38bdf8",
  /** Behind what is switched on or picked. */
  accentSoft: "rgba(56, 189, 248, 0.14)",
  /** Text and icons over the accent. */
  onAccent: "#04121f",
} as const;

const spacingScale = {
  xs: "4px",
  sm: "8px",
  md: "12px",
  lg: "16px",
  xl: "24px",
} as const;

const fontStacks = {
  body: 'Geist, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  mono: '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
} as const;

export const vars = createGlobalTheme(":root", {
  color: colorPalette,
  spacing: spacingScale,
  font: fontStacks,
});

export const themeValues = {
  color: colorPalette,
  spacing: spacingScale,
  font: fontStacks,
};
