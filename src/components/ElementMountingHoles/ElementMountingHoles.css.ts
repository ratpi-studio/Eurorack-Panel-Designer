import { style } from "@vanilla-extract/css";

import { vars } from "@styles/theme.css";

export const root = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing.sm,
});

export const toggleRow = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing.sm,
});

export const checkbox = style({
  width: "18px",
  height: "18px",
});

export const label = style({
  fontSize: "14px",
  color: vars.color.textPrimary,
});

export const description = style({
  margin: 0,
  color: vars.color.textSecondary,
  fontSize: "13px",
});

export const grid = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing.sm,
});

export const field = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing.xs,
});

export const fieldLabel = style({
  fontSize: "12px",
  color: vars.color.textSecondary,
});

export const numberInput = style({
  height: "36px",
  borderRadius: "8px",
  border: `1px solid ${vars.color.border}`,
  backgroundColor: vars.color.field,
  color: vars.color.textPrimary,
  fontSize: "14px",
  padding: `0 ${vars.spacing.sm}`,
});

export const slider = style({
  width: "100%",
});

export const rotationValue = style({
  marginLeft: vars.spacing.xs,
  fontSize: "12px",
  color: vars.color.textSecondary,
});
