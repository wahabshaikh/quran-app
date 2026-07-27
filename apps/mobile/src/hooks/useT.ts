import { useCallback, useMemo } from 'react';
import { I18nManager } from 'react-native';
import { useSettings } from '../store/settings';
import { detectLocale, isRTL, translate, type LocaleCode, type TranslationKey } from '../i18n';

export function useLocale(): LocaleCode {
  const stored = useSettings((s) => s.locale);
  return useMemo(() => {
    if (stored && stored in { en: 1, ar: 1, ur: 1, id: 1, tr: 1, fr: 1, bn: 1, ms: 1, ha: 1, es: 1 }) {
      return stored as LocaleCode;
    }
    return detectLocale();
  }, [stored]);
}

/**
 * Translation hook.
 *
 * `dir` is exposed so layouts can use start/end semantics without reaching for
 * I18nManager directly — see docs/DESIGN.md §6.
 */
export function useT() {
  const locale = useLocale();
  const rtl = isRTL(locale);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale]
  );

  return useMemo(
    () => ({
      t,
      locale,
      rtl,
      /** True when the *app chrome* should mirror. Qur'anic text is always RTL. */
      writingDirection: (rtl ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
      systemRTL: I18nManager.isRTL,
    }),
    [t, locale, rtl]
  );
}
