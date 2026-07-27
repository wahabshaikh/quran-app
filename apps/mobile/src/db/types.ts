export type Surah = {
  id: number;
  name_ar: string;
  name_translit: string;
  revelation_place: 'makkah' | 'madinah';
  ayah_count: number;
  first_ayah_id: number;
};

export type SurahWithName = Surah & {
  /** Localised name, falling back to the transliteration. */
  name: string;
  meaning: string | null;
};

export type Ayah = {
  id: number;
  surah: number;
  ayah: number;
  text: string;
  juz: number;
  sajdah: number;
};

export type AyahFull = Ayah & {
  translation: string | null;
  transliteration: string | null;
};

export type TajweedSpan = {
  rule: string;
  start: number;
  end: number;
  confidence: 'certain' | 'review';
};

export type Word = {
  id: number;
  ayah_id: number;
  position: number;
  text: string;
  root: string | null;
  lemma: string | null;
  pos: string | null;
  features: string | null;
  /** Short English gloss under the Arabic word. */
  gloss: string | null;
};

export type Edition = {
  id: string;
  kind: string;
  lang: string;
  name: string;
  author: string | null;
  direction: string;
  bundled: number;
};

/** The five levels of engagement with an ayah. See docs/DESIGN.md. */
export type MasteryLevel = 0 | 1 | 2 | 3 | 4 | 5;

export type ReviewCard = {
  ayah_id: number;
  mastery: MasteryLevel;
  /** SM-2 state. */
  ease: number;
  interval_days: number;
  reps: number;
  due_at: string;
  last_reviewed_at: string | null;
};
