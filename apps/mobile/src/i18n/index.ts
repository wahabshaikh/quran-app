/**
 * Minimal, dependency-free i18n.
 *
 * Deliberately small: we need ICU-style plurals, named interpolation and RTL
 * awareness, and nothing else. Pulling in a full i18n library would add weight
 * to an app whose whole promise is being light and offline.
 *
 * Rules (enforced in review):
 *  - No user-facing literal strings in components. Everything goes through t().
 *  - Never concatenate translated fragments; use interpolation.
 *  - Use plural forms rather than "1 ayah(s)".
 */
import { getLocales } from 'expo-localization';

import en from './locales/en.json';
import ar from './locales/ar.json';
import ur from './locales/ur.json';
import id from './locales/id.json';
import tr from './locales/tr.json';
import fr from './locales/fr.json';
import bn from './locales/bn.json';
import ms from './locales/ms.json';
import ha from './locales/ha.json';
import es from './locales/es.json';

export type Catalogue = typeof en;
export type TranslationKey = keyof Catalogue;

export const LOCALES = {
  en: { label: 'English', native: 'English', rtl: false, catalogue: en },
  ar: { label: 'Arabic', native: 'العربية', rtl: true, catalogue: ar },
  ur: { label: 'Urdu', native: 'اردو', rtl: true, catalogue: ur },
  id: { label: 'Indonesian', native: 'Bahasa Indonesia', rtl: false, catalogue: id },
  tr: { label: 'Turkish', native: 'Türkçe', rtl: false, catalogue: tr },
  fr: { label: 'French', native: 'Français', rtl: false, catalogue: fr },
  bn: { label: 'Bengali', native: 'বাংলা', rtl: false, catalogue: bn },
  ms: { label: 'Malay', native: 'Bahasa Melayu', rtl: false, catalogue: ms },
  ha: { label: 'Hausa', native: 'Hausa', rtl: false, catalogue: ha },
  es: { label: 'Spanish', native: 'Español', rtl: false, catalogue: es },
} as const;

export type LocaleCode = keyof typeof LOCALES;

export const isRTL = (locale: LocaleCode) => LOCALES[locale].rtl;

/** The device's preferred locale, if we support it. */
export function detectLocale(): LocaleCode {
  for (const l of getLocales()) {
    const code = l.languageCode as LocaleCode | null;
    if (code && code in LOCALES) return code;
  }
  return 'en';
}

type Params = Record<string, string | number>;

/**
 * Look up `key` in `locale`, falling back to English so a missing translation
 * degrades to readable text rather than a raw key.
 */
export function translate(locale: LocaleCode, key: TranslationKey, params?: Params): string {
  const catalogue = LOCALES[locale]?.catalogue as Partial<Catalogue> | undefined;
  let raw = (catalogue?.[key] ?? en[key] ?? key) as string;

  if (!params) return raw;

  // Plural selection: "{count, plural, one {# ayah} other {# ayat}}"
  raw = raw.replace(
    /\{(\w+),\s*plural,\s*one\s*\{([^}]*)\}\s*other\s*\{([^}]*)\}\}/g,
    (_m, name: string, one: string, other: string) => {
      const n = Number(params[name] ?? 0);
      return (n === 1 ? one : other).replace(/#/g, String(n));
    }
  );

  // Named interpolation: "{name}"
  return raw.replace(/\{(\w+)\}/g, (_m, name: string) =>
    params[name] !== undefined ? String(params[name]) : `{${name}}`
  );
}
