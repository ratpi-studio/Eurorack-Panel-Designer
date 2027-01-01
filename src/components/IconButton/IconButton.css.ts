import { style, styleVariants } from "@vanilla-extract/css";

import { vars } from "@styles/theme.css";

const DANGER_COLOR = "#f87171";

const base = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: "32px",
  height: "32px",
  padding: 0,
  borderRadius: "8px",
  cursor: "pointer",
  selectors: {
    "&:disabled": {
      opacity: 0.4,
      cursor: "not-allowed",
    },
    "&:focus-visible": {
      outline: `2px solid ${vars.color.accent}`,
      outlineOffset: "2px",
    },
    // Toggles: the option they switch is on.
    '&[aria-pressed="true"]': {
      backgroundColor: vars.color.accentSoft,
      color: vars.color.accent,
    },
  },
});

export const button = styleVariants({
  outline: [
    base,
    {
      border: "1px solid transparent",
      backgroundColor: vars.color.field,
      color: vars.color.textPrimary,
      selectors: {
        '&:hover:not(:disabled):not([aria-pressed="true"])': {
          backgroundColor: vars.color.hover,
        },
      },
    },
  ],
  ghost: [
    base,
    {
      border: "1px solid transparent",
      backgroundColor: "transparent",
      color: vars.color.textSecondary,
      selectors: {
        '&:hover:not(:disabled):not([aria-pressed="true"])': {
          backgroundColor: vars.color.hover,
          color: vars.color.textPrimary,
        },
      },
    },
  ],
  primary: [
    base,
    {
      border: `1px solid ${vars.color.accent}`,
      backgroundColor: vars.color.accent,
      color: vars.color.onAccent,
      selectors: {
        '&:hover:not(:disabled):not([aria-pressed="true"])': {
          filter: "brightness(1.08)",
        },
      },
    },
  ],
  danger: [
    base,
    {
      border: "1px solid transparent",
      backgroundColor: vars.color.field,
      color: DANGER_COLOR,
      selectors: {
        '&:hover:not(:disabled):not([aria-pressed="true"])': {
          backgroundColor: "rgba(248, 113, 113, 0.12)",
        },
      },
    },
  ],
});
