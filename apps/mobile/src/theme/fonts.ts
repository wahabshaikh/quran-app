/**
 * Qur'anic Arabic typeface.
 *
 * Preferred face: KFGQPC Uthmanic Script HAFS (free for commercial redistribution
 * with attribution — see docs/DATA.md §Fonts). The official zip was unreachable
 * from the build sandbox, so we ship Amiri Quran (OFL) as an interim mushaf-
 * capable face that includes U+06DD (ayah end marker).
 *
 * To switch to KFGQPC when you have the file:
 *   1. Drop UthmanicHafs.ttf into apps/mobile/assets/fonts/
 *   2. Point FONT_MAP + ARABIC_FONT at 'UthmanicHafs'
 *   3. Attribute King Fahd Complex in the Sources screen
 */

export const ARABIC_FONT: string | undefined = 'AmiriQuran';

/** Font map for `useFonts`. */
export const FONT_MAP: Record<string, number> = {
  AmiriQuran: require('../../assets/fonts/AmiriQuran.ttf'),
};

/**
 * Style fragment for any Qur'anic Arabic text. Always use this rather than
 * setting `fontFamily` by hand, so enabling the real font is a one-line change.
 */
export const arabicFontStyle = ARABIC_FONT ? { fontFamily: ARABIC_FONT } : {};
