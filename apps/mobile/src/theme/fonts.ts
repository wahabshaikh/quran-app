/**
 * Qur'anic Arabic typeface.
 *
 * The mushaf must look like the mushaf people know, which means the KFGQPC
 * Uthmanic Script HAFS face. That file is licensed and is NOT in this repo —
 * see docs/ROADMAP.md P0 #15 and docs/DATA.md §Fonts.
 *
 * Until it is dropped in, `ARABIC_FONT` is undefined and React Native falls back
 * to the platform Arabic face, which renders correctly but is not the mushaf
 * shape. The app is fully usable either way; nothing crashes on a missing font.
 *
 * TO ENABLE:
 *   1. Put UthmanicHafs.ttf in apps/mobile/assets/fonts/
 *   2. Uncomment the require + useFonts entry below
 *   3. Set ARABIC_FONT = 'UthmanicHafs'
 */

export const ARABIC_FONT: string | undefined = undefined;

/** Font map for `useFonts`. Empty until the licensed file is present. */
export const FONT_MAP: Record<string, number> = {
  // UthmanicHafs: require('../../assets/fonts/UthmanicHafs.ttf'),
};

/**
 * Style fragment for any Qur'anic Arabic text. Always use this rather than
 * setting `fontFamily` by hand, so enabling the real font is a one-line change.
 */
export const arabicFontStyle = ARABIC_FONT ? { fontFamily: ARABIC_FONT } : {};
