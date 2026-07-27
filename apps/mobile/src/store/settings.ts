import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_ARABIC_SIZE_INDEX, DEFAULT_VISIBLE_RULES, type TajweedRule } from '../theme/tokens';

export type ThemePreference = 'system' | 'light' | 'dark';

/** How much the user has committed to reading each day. */
export type WirdSize = 1 | 3 | 5 | 10 | 20;

export type SettingsState = {
  /** null until onboarding completes. */
  locale: string | null;
  theme: ThemePreference;

  /** Reader preferences. */
  arabicSizeIndex: number;
  showTranslation: boolean;
  showTransliteration: boolean;
  showTajweed: boolean;
  visibleTajweedRules: TajweedRule[];
  translationEdition: string;
  tafsirEdition: string;
  reciterId: string;

  /** Habit. */
  wirdSize: WirdSize;
  reminderHour: number | null;

  /** Accessibility. */
  tajweedLabels: boolean;

  onboarded: boolean;

  set: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void;
  toggleRule: (rule: TajweedRule) => void;
  reset: () => void;
};

const defaults = {
  locale: null,
  theme: 'system' as ThemePreference,
  arabicSizeIndex: DEFAULT_ARABIC_SIZE_INDEX,
  showTranslation: true,
  showTransliteration: false,
  showTajweed: true,
  visibleTajweedRules: DEFAULT_VISIBLE_RULES,
  translationEdition: 'eng-abdullahyusufal',
  tafsirEdition: 'en-tafisr-ibn-kathir',
  reciterId: 'alafasy',
  wirdSize: 5 as WirdSize,
  reminderHour: null,
  tajweedLabels: false,
  onboarded: false,
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults,
      set: (key, value) => set({ [key]: value } as Pick<SettingsState, typeof key>),
      toggleRule: (rule) =>
        set((s) => ({
          visibleTajweedRules: s.visibleTajweedRules.includes(rule)
            ? s.visibleTajweedRules.filter((r) => r !== rule)
            : [...s.visibleTajweedRules, rule],
        })),
      reset: () => set(defaults),
    }),
    {
      name: 'sanad.settings',
      storage: createJSONStorage(() => AsyncStorage),
      // `set`/`toggleRule`/`reset` are functions; only persist data.
      partialize: (s) =>
        Object.fromEntries(
          Object.entries(s).filter(([, v]) => typeof v !== 'function')
        ) as SettingsState,
    }
  )
);
