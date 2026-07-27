/**
 * Single source of truth for brand identity.
 *
 * Renaming the app should mean editing this file and nothing else. Nothing
 * user-facing may hardcode the product name — see docs/BRAND.md.
 */
export const BRAND = {
  /** Product name, as shown to users. */
  name: 'Sanad',
  /** Arabic rendering of the name. */
  nameAr: 'سَنَد',
  /** Reverse-DNS identifier, used for the bundle id and deep-link scheme. */
  slug: 'sanad',
  scheme: 'sanad',
  bundleId: 'com.wahabshaikh.sanad',

  /** Where the Studio lives. Used by the "make a video" deep link. */
  studioUrl: 'https://sanad.app/studio',
  siteUrl: 'https://sanad.app',

  /** Entirely optional. Never shown during recitation, never nagging. */
  donateUrl: 'https://buymeacoffee.com/wahabshaikh',

  supportEmail: 'hey.wahabshaikh@gmail.com',
} as const;
