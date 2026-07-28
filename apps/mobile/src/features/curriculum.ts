/**
 * The tajweed curriculum.
 *
 * Original content written for this app — not scraped. It is deliberately
 * sequenced so that every rule taught can immediately be *seen* in the reader,
 * because the lesson generator pulls real ayat that contain the rule from the
 * tajweed table. That link between lesson and mushaf is the core of the product.
 *
 * IMPORTANT: every explanation here must be checked by a qualified reviewer
 * before release. See docs/ROADMAP.md P0 #19.
 */
import type { TajweedRule } from '../theme/tokens';

export type Lesson = {
  id: string;
  /** The rule this lesson teaches; used to pull real examples from the DB. */
  rule: TajweedRule | null;
  titleKey: string;
  /** Short teaching text, shown before the practice questions. */
  body: string;
  /** Plain-language rule of thumb the learner should walk away with. */
  takeaway: string;
};

export type Unit = {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  lessons: Lesson[];
  /**
   * Units beyond the first teach rules that stay hidden in the default reader
   * until scholarly sign-off (DEFAULT_VISIBLE_RULES). Ship only unit 1 in v1.
   */
  shipInV1?: boolean;
};

/** Units exposed in the Learn tab for the App Store launch. */
export function launchCurriculum(): Unit[] {
  return CURRICULUM.filter((u) => u.shipInV1);
}

export const CURRICULUM: Unit[] = [
  {
    id: 'u1',
    number: 1,
    shipInV1: true,
    title: 'The sounds you already make',
    subtitle: 'Start with the rules your mouth follows without being told.',
    lessons: [
      {
        id: 'u1l1',
        rule: 'madd_2',
        titleKey: 'tajweed.madd_2',
        body: 'Some vowels are held longer than others. When alif follows a fatha, waw follows a damma, or ya follows a kasra, the sound stretches for two counts — about as long as it takes to say "one, two" quietly.\n\nThis is the most common rule in the Qur\'an. You are almost certainly already doing it.',
        takeaway: 'Alif after fatha, waw after damma, ya after kasra → hold for two counts.',
      },
      {
        id: 'u1l2',
        rule: 'ghunnah',
        titleKey: 'tajweed.ghunnah',
        body: 'When noon or meem carries a shadda, the sound resonates through the nose and is held for two counts before you move on.\n\nPut a finger lightly on your nose and say "inna". You should feel it buzz. That buzz is the ghunnah.',
        takeaway: 'Noon or meem with shadda → hold the nasal buzz for two counts.',
      },
      {
        id: 'u1l3',
        rule: 'qalqalah',
        titleKey: 'tajweed.qalqalah',
        body: 'Five letters — ق ط ب ج د — bounce slightly when they carry a sukun. The sound echoes without you adding a vowel to it.\n\nThe mistake to avoid is turning the echo into a full vowel: it is "ab", not "aba".',
        takeaway: 'ق ط ب ج د with sukun → a light bounce, never a vowel.',
      },
    ],
  },
  {
    id: 'u2',
    number: 2,
    title: 'The silent letters',
    subtitle: 'Letters that are written but not always pronounced.',
    lessons: [
      {
        id: 'u2l1',
        rule: 'hamzat_wasl',
        titleKey: 'tajweed.hamzat_wasl',
        body: 'The alif with a small sad above it (ٱ) is a "connecting hamza". If you begin reciting from it, you pronounce it. If you arrive at it from the previous word, you skip straight past it to the next letter.\n\nThis is why "bismillah" is not "bism-illah" with a pause.',
        takeaway: 'Starting fresh → pronounce it. Continuing → glide over it.',
      },
      {
        id: 'u2l2',
        rule: 'lam_shamsiyyah',
        titleKey: 'tajweed.lam_shamsiyyah',
        body: 'The lam of "al-" is sometimes silent. When the letter after it is one of the fourteen "sun letters", the lam disappears and that letter doubles instead.\n\nYou can spot it without memorising the list: if the letter after the lam carries a shadda, the lam is silent.',
        takeaway: 'Shadda on the letter after "al-" → the lam is silent.',
      },
    ],
  },
  {
    id: 'u3',
    number: 3,
    title: 'What happens to noon',
    subtitle: 'The four ways a silent noon behaves, depending on what follows it.',
    lessons: [
      {
        id: 'u3l1',
        rule: 'idghaam_ghunnah',
        titleKey: 'tajweed.idghaam_ghunnah',
        body: 'A silent noon or tanween followed by ي ن م و merges into that letter, carrying the nasal buzz with it. The noon is no longer heard as a separate sound.',
        takeaway: 'Noon sakinah + ينمو → merge, with ghunnah.',
      },
      {
        id: 'u3l2',
        rule: 'idghaam_no_ghunnah',
        titleKey: 'tajweed.idghaam_no_ghunnah',
        body: 'Before lam and ra, the noon merges in the same way — but with no nasal buzz at all. The transition is clean.',
        takeaway: 'Noon sakinah + ل ر → merge, no ghunnah.',
      },
      {
        id: 'u3l3',
        rule: 'iqlab',
        titleKey: 'tajweed.iqlab',
        body: 'Before a single letter — ب — the noon turns into a meem sound, held with a light ghunnah. Your lips close where they otherwise would not.\n\nThis happens in only a small number of places in the whole Qur\'an, which makes it easy to learn well.',
        takeaway: 'Noon sakinah + ب → say meem, with ghunnah.',
      },
      {
        id: 'u3l4',
        rule: 'ikhfa',
        titleKey: 'tajweed.ikhfa',
        body: 'For the remaining fifteen letters, the noon is neither fully pronounced nor fully merged — it is hidden. The tongue prepares for the next letter while the sound hums through the nose.\n\nIkhfa is the most common of the four, so when in doubt, and the letter is not one of the special cases, it is usually this.',
        takeaway: 'Noon sakinah + any of the other fifteen → hide it, with ghunnah.',
      },
    ],
  },
];

export const ALL_LESSONS = CURRICULUM.flatMap((u) => u.lessons);

export function findLesson(id: string): { unit: Unit; lesson: Lesson } | null {
  for (const unit of CURRICULUM) {
    const lesson = unit.lessons.find((l) => l.id === id);
    if (lesson) return { unit, lesson };
  }
  return null;
}
