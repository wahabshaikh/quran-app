/**
 * Backgrounds for shared ayah videos.
 *
 * Deliberately abstract — gradients, paper, ink. No photographs of mosques,
 * sunsets, or people, which are the visual cliché of the category and carry
 * real risk of looking unserious next to revelation. See docs/BRAND.md.
 */
export type Background = {
  id: string;
  label: string;
  css: string;
  /** Optional overlay drawn on top, e.g. a vignette. */
  overlay?: string;
  ink: string;
  muted: string;
};

export const BACKGROUNDS: Record<string, Background> = {
  parchment: {
    id: 'parchment',
    label: 'Parchment',
    css: 'linear-gradient(160deg, #FBF7F0 0%, #F1E8D8 100%)',
    ink: '#1C1A17',
    muted: '#6B6459',
  },
  ink: {
    id: 'ink',
    label: 'Ink',
    css: 'linear-gradient(160deg, #171613 0%, #241F1A 100%)',
    ink: '#F2EDE3',
    muted: '#A79E90',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    css: 'linear-gradient(160deg, #06342C 0%, #0E6E5C 100%)',
    ink: '#F0FAF7',
    muted: '#9CCFC3',
  },
  night: {
    id: 'night',
    label: 'Night',
    css: 'linear-gradient(170deg, #0B1220 0%, #1B2A4A 60%, #24344F 100%)',
    overlay: 'radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.06), transparent 60%)',
    ink: '#EEF3FB',
    muted: '#9FB0CC',
  },
  gold: {
    id: 'gold',
    label: 'Gold leaf',
    css: 'linear-gradient(150deg, #2A1F0B 0%, #56421A 55%, #8A6B27 100%)',
    ink: '#FBF3E0',
    muted: '#D6BE8C',
  },
  plain: {
    id: 'plain',
    label: 'Plain',
    css: '#FFFFFF',
    ink: '#111111',
    muted: '#666666',
  },
};

/** Ids are a closed set even though the map is typed loosely for `overlay`. */
export type BackgroundId = 'parchment' | 'ink' | 'emerald' | 'night' | 'gold' | 'plain';

/** Social presets. Vertical first — it is where this content actually travels. */
export const FORMATS = {
  story: { id: 'story', label: 'Story / Reel', width: 1080, height: 1920 },
  square: { id: 'square', label: 'Square post', width: 1080, height: 1080 },
  landscape: { id: 'landscape', label: 'YouTube', width: 1920, height: 1080 },
} as const;

export type FormatId = keyof typeof FORMATS;
