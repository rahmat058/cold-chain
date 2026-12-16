import { colors } from "./colors";

export const lightTheme = {
  brand: colors.brand[600],
  brandHover: colors.brand[700],
  brandSoft: colors.brand[50],
  navy: colors.navy[900],
  textPrimary: colors.text.primary,
  textSecondary: colors.text.secondary,
  textMuted: colors.text.muted,
  surface: colors.surface,
  canvas: colors.canvas,
  border: colors.border,
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
  info: colors.info,
} as const;

export const darkTheme = {
  brand: colors.brand[500],
  brandHover: colors.brand[600],
  brandSoft: colors.navy[800],
  navy: colors.navy[900],
  textPrimary: colors.canvas,
  textSecondary: colors.text.muted,
  textMuted: colors.text.secondary,
  surface: colors.navy[900],
  canvas: colors.navy[800],
  border: colors.navy[800],
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
  info: colors.info,
} as const;
