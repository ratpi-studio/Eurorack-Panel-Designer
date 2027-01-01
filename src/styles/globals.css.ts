import { globalStyle } from "@vanilla-extract/css";

import { vars } from "./theme.css";
import "./uiFonts.css";

globalStyle("*", {
  boxSizing: "border-box",
});

// Checkboxes, lists, sliders and scrollbars drawn by the browser follow the theme.
globalStyle(":root", {
  colorScheme: "dark",
  accentColor: vars.color.accent,
  scrollbarColor: `${vars.color.selected} transparent`,
});

globalStyle("*", {
  scrollbarWidth: "thin",
});

globalStyle("html, body, #root", {
  margin: 0,
  padding: 0,
  height: "100%",
  fontFamily: vars.font.body,
  backgroundColor: vars.color.background,
  color: vars.color.textPrimary,
});

// Browsers set form controls in a font of their own.
globalStyle("button, input, select, textarea", {
  fontFamily: "inherit",
});

globalStyle("button, a, input, select", {
  transition: "background-color 120ms ease, border-color 120ms ease, color 120ms ease",
});

globalStyle("body", {
  display: "flex",
  flexDirection: "column",
  minHeight: "100vh",
});

globalStyle("#root", {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  minHeight: 0,
});

globalStyle("main", {
  flex: 1,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  backgroundColor: "transparent",
});

globalStyle("h1", {
  marginBottom: vars.spacing.md,
});

globalStyle("p", {
  margin: 0,
  color: vars.color.textSecondary,
});

// Icons sit next to their label in flex buttons: they keep their size when the label is long.
globalStyle(".lucide", {
  flexShrink: 0,
});
