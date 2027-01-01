import { style } from "@vanilla-extract/css";

import { vars } from "@styles/theme.css";

export const root = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing.md,
});

export const header = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.spacing.sm,
});

export const title = style({
  fontSize: "14px",
  fontWeight: 600,
  color: vars.color.textPrimary,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});

export const subtitle = style({
  fontSize: "12px",
  color: vars.color.textSecondary,
});

export const list = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(58px, 1fr))",
  gap: vars.spacing.xs,
  maxHeight: "520px",
  overflowY: "auto",
  padding: 0,
  paddingRight: vars.spacing.xs,
});

export const card = style({
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  minWidth: 0,
  padding: `${vars.spacing.xs} 2px`,
  backgroundColor: "transparent",
  borderRadius: "8px",
  border: "1px solid transparent",
  textAlign: "center",
  cursor: "pointer",
  color: vars.color.textPrimary,
  selectors: {
    "&:hover": {
      backgroundColor: vars.color.hover,
    },
  },
});

// The element being placed stands out: it turns to the accent color.
export const cardActive = style([
  card,
  {
    color: vars.color.accent,
    backgroundColor: vars.color.accentSoft,
    selectors: {
      "&:hover": {
        backgroundColor: vars.color.accentSoft,
      },
    },
  },
]);

export const icon = style({
  width: "42px",
  height: "42px",
  borderRadius: "10px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: vars.color.field,
});

export const cardContent = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "2px",
  width: "100%",
});

export const cardTitle = style({
  fontWeight: 500,
  fontSize: "11px",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  maxWidth: "100%",
  textAlign: "center",
});

export const cardAction = style({
  fontSize: "12px",
  color: vars.color.textSecondary,
  fontWeight: 600,
  textTransform: "uppercase",
  textAlign: "right",
});
