import {Platform} from 'react-native';

/**
 * Midnight Neon Design System (Cross-Platform Android & iOS)
 * Deep indigo-plum surfaces, Hot Pink primary actions, Electric Cyan highlights, and Warm Amber wallet accents.
 */
export const Colors = {
  // Surfaces & Canvas
  background: '#120C24',
  surfaceLowest: '#0D081A',
  surface: '#1E1538',
  surfaceLight: '#2A1E4D',
  surfaceElevated: '#32245C',

  // Primary (Hot Pink)
  primary: '#E11D74',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D91670',

  // Secondary (Electric Cyan)
  secondary: '#00D4FF',
  onSecondary: '#120C24',
  secondaryContainer: '#0E3A53',
  onSecondaryContainer: '#BAE6FD',

  // Tertiary (Electric Violet)
  tertiary: '#7C3AED',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#2E1065',
  onTertiaryContainer: '#DDD6FE',

  // Accent (Warm Amber — Ratings & Wallet Recharge)
  accent: '#FACC15',
  onAccent: '#120C24',
  accentContainer: '#422006',
  onAccentContainer: '#FEF08A',
  coins: '#FACC15',

  // Status
  online: '#10B981',
  onlineContainer: '#064E3B',
  onOnlineContainer: '#6EE7B7',
  busy: '#F43F5E',
  error: '#F43F5E',
  errorContainer: '#4C0519',
  onErrorContainer: '#FFE4E6',
  offline: '#8B7AB8',

  // Typography & Outlines
  textPrimary: '#F8F5FF',
  textSecondary: '#C4B5FD',
  textMuted: '#8B7AB8',
  outline: '#8B7AB8',
  border: '#36285E',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const Radii = {
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  pill: 9999,
};

export const Fonts = {
  // Uses native iOS SF Pro / Android Roboto by default so iOS never throws
  // "Unrecognized font family" before custom fonts are linked via react-native-asset.
  display: Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: undefined,
  }),
  body: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: undefined,
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
};
