/**
 * Design tokens. See docs/DESIGN.md for the rationale behind each scale.
 *
 * Rule: components consume semantic tokens (`c.accent`), never raw hex.
 */

export const palette = {
  light: {
    bg: '#FBF7F0', // warm paper — never pure white, it fatigues long reading
    bgElevated: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#F4EEE4',
    ink: '#1C1A17',
    inkMuted: '#6B6459',
    inkFaint: '#9A9084',
    accent: '#0E6E5C',
    accentSoft: '#DCEFE9',
    accentInk: '#FFFFFF',
    gold: '#B0842B',
    goldSoft: '#F6EBD2',
    rule: '#E7DFD2',
    success: '#0E6E5C',
    warning: '#B0842B',
    danger: '#A33A2A',
    scrim: 'rgba(28,26,23,0.45)',
  },
  dark: {
    bg: '#141310', // warm near-black, deliberately not blue-black
    bgElevated: '#1E1C18',
    surface: '#1E1C18',
    surfaceAlt: '#262320',
    ink: '#F2EDE3',
    inkMuted: '#A79E90',
    inkFaint: '#7A7266',
    accent: '#3FA98F',
    accentSoft: '#12332C',
    accentInk: '#08201B',
    gold: '#D8AC55',
    goldSoft: '#332918',
    rule: '#302C26',
    success: '#3FA98F',
    warning: '#D8AC55',
    danger: '#E0705C',
    scrim: 'rgba(0,0,0,0.6)',
  },
} as const;

export type ColorScheme = keyof typeof palette;
/** Same keys in both schemes, values widened to string so either can be assigned. */
export type Colors = { -readonly [K in keyof (typeof palette)['light']]: string };

/** 4pt grid. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

/**
 * Latin/UI type scale. Sizes are multiplied by the system Dynamic Type scale at
 * render time — never bake in a fixed pixel height around these.
 */
export const type = {
  display: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  headline: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const;

export type TypeToken = keyof typeof type;

/**
 * Arabic sizing is controlled by its own user setting, independent of system
 * Dynamic Type — readers overwhelmingly want large Arabic with normal-sized UI.
 * Line height is 2x the font size because Uthmani diacritics need the vertical
 * room; cramped tashkeel is the most common legibility failure in Quran apps.
 */
export const ARABIC_SIZES = [26, 30, 34, 40, 46, 54] as const;
export const ARABIC_LINE_HEIGHT_RATIO = 2;
export const DEFAULT_ARABIC_SIZE_INDEX = 2;

export const elevation = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sheet: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
} as const;

/** Minimum tappable size, per Apple HIG. Enforced by ui/Pressable. */
export const MIN_TAP_TARGET = 44;

export const motion = {
  fast: 150,
  base: 220,
  slow: 320,
} as const;

/**
 * Tajweed rule colours.
 *
 * These are semantic data, not decoration — the same rule must be the same
 * colour in the reader, the lessons and the Studio. Colour is never the only
 * channel: tapping a span always reveals the rule name and explanation.
 */
export const TAJWEED_COLORS = {
  ghunnah: { light: '#7C3AED', dark: '#A78BFA' },
  idghaam_ghunnah: { light: '#0891B2', dark: '#22D3EE' },
  idghaam_no_ghunnah: { light: '#0E7490', dark: '#67E8F9' },
  idghaam_shafawi: { light: '#0891B2', dark: '#22D3EE' },
  ikhfa: { light: '#DB2777', dark: '#F472B6' },
  ikhfa_shafawi: { light: '#BE185D', dark: '#F9A8D4' },
  iqlab: { light: '#EA580C', dark: '#FB923C' },
  qalqalah: { light: '#CA8A04', dark: '#FACC15' },
  madd_2: { light: '#16A34A', dark: '#4ADE80' },
  madd_246: { light: '#15803D', dark: '#22C55E' },
  madd_4: { light: '#15803D', dark: '#22C55E' },
  madd_6: { light: '#166534', dark: '#16A34A' },
  madd_muttasil: { light: '#15803D', dark: '#22C55E' },
  madd_munfasil: { light: '#4D7C0F', dark: '#A3E635' },
  hamzat_wasl: { light: '#94A3B8', dark: '#64748B' },
  lam_shamsiyyah: { light: '#94A3B8', dark: '#64748B' },
  silent: { light: '#94A3B8', dark: '#64748B' },
} as const;

export type TajweedRule = keyof typeof TAJWEED_COLORS;

/**
 * Rules we are confident enough to colour by default in v1.
 * The rest are computed and stored, but stay behind an "advanced" toggle until
 * they have been through scholarly review. See docs/DATA.md.
 */
export const DEFAULT_VISIBLE_RULES: TajweedRule[] = [
  'hamzat_wasl',
  'lam_shamsiyyah',
  'ghunnah',
  'qalqalah',
  'madd_2',
];
