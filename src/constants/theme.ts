/**
 * SISTEMA DE DISEÑO EJECUTIVO: "NORDIC EMERALD & AGRO SLATE"
 * Calibrado con contraste AAA (WCAG 2.1) para lectura bajo sol directo en el campo
 * y modo nocturno profundo para cabina de tractor / escritorio.
 */

export interface ThemeColors {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  heroBackground: string;
  heroBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primarySoft: string;
  accentGold: string;
  accentGoldSoft: string;
  usdBadgeBg: string;
  usdBadgeText: string;
  pygBadgeBg: string;
  pygBadgeText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  border: string;
  borderStrong: string;
  skeletonBase: string;
}

export const LIGHT_THEME: ThemeColors = {
  mode: 'light',
  background: '#F4F5F7',        // Corporate Slate Gray (neutro, limpio)
  surface: '#FFFFFF',           // Blanco Puro para superficies y tablas
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F5F9',      // Slate 100 neutro (sin tinte pastel)
  heroBackground: '#0F172A',    // Executive Deep Slate
  heroBorder: '#1E293B',
  textPrimary: '#0F172A',       // Slate 900 (Contraste 17:1)
  textSecondary: '#475569',     // Slate 600
  textMuted: '#64748B',         // Slate 500
  textInverse: '#F8FAFC',
  primary: '#0F5132',           // Deep Institutional Forest (sobrio y autoritativo)
  primarySoft: '#ECFDF5',       // Tinte sutil institucional
  accentGold: '#9A3412',        // Muted Ochre / Terracotta
  accentGoldSoft: '#FFFBEB',
  usdBadgeBg: '#F0FDF4',
  usdBadgeText: '#166534',
  pygBadgeBg: '#EFF6FF',
  pygBadgeText: '#1E40AF',
  success: '#15803D',           // Sober Emerald
  successSoft: '#F0FDF4',
  warning: '#B45309',           // Deep Amber
  warningSoft: '#FFFBEB',
  danger: '#B91C1C',            // Deep Crimson
  dangerSoft: '#FEF2F2',
  border: '#E2E8F0',            // Slate 200 hairline
  borderStrong: '#CBD5E1',      // Slate 300
  skeletonBase: '#E2E8F0',
};

export const DARK_THEME: ThemeColors = {
  mode: 'dark',
  background: '#0B0F14',        // Deep Carbon Slate
  surface: '#111827',           // Slate 900 Card / Table
  surfaceElevated: '#1F2937',
  surfaceMuted: '#1E293B',
  heroBackground: '#0F172A',
  heroBorder: '#334155',
  textPrimary: '#F8FAFC',       // Slate 50
  textSecondary: '#CBD5E1',     // Slate 300
  textMuted: '#94A3B8',         // Slate 400
  textInverse: '#0F172A',
  primary: '#10B981',           // Crisp Emerald on dark
  primarySoft: '#064E3B',
  accentGold: '#F59E0B',
  accentGoldSoft: '#451A03',
  usdBadgeBg: '#064E3B',
  usdBadgeText: '#6EE7B7',
  pygBadgeBg: '#1E293B',
  pygBadgeText: '#93C5FD',
  success: '#22C55E',
  successSoft: '#052E16',
  warning: '#F59E0B',
  warningSoft: '#451A03',
  danger: '#EF4444',
  dangerSoft: '#450A0A',
  border: '#1E293B',
  borderStrong: '#334155',
  skeletonBase: '#1E293B',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const RADIUS = {
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  full: 9999,
} as const;

