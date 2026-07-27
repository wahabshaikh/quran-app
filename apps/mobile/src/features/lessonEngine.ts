/**
 * Generates practice questions from the mushaf itself.
 *
 * The point: a learner should never practise a tajweed rule on a made-up
 * example. Every question here is built from a real ayah that genuinely
 * contains the rule, pulled live from the `tajweed` table — which means the
 * question bank grows automatically with the data and never goes stale.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { TAJWEED_COLORS, type TajweedRule } from '../theme/tokens';
import type { TajweedSpan } from '../db/types';
import { translate, type LocaleCode, type TranslationKey } from '../i18n';

export type Question = {
  prompt: string;
  ayahText: string;
  reference: string;
  spans: TajweedSpan[];
  choices: string[];
  answer: string;
  explanation: string;
  /** Rule to reveal once the learner has answered. */
  revealRule: TajweedRule | null;
};

/** Plausible distractors: rules a learner might genuinely confuse with this one. */
const CONFUSABLE: Partial<Record<TajweedRule, TajweedRule[]>> = {
  ghunnah: ['ikhfa', 'idghaam_ghunnah', 'qalqalah'],
  qalqalah: ['ghunnah', 'madd_2', 'ikhfa'],
  madd_2: ['madd_6', 'ghunnah', 'qalqalah'],
  hamzat_wasl: ['lam_shamsiyyah', 'madd_2', 'ghunnah'],
  lam_shamsiyyah: ['hamzat_wasl', 'idghaam_no_ghunnah', 'ghunnah'],
  ikhfa: ['idghaam_ghunnah', 'iqlab', 'ghunnah'],
  idghaam_ghunnah: ['ikhfa', 'idghaam_no_ghunnah', 'iqlab'],
  idghaam_no_ghunnah: ['idghaam_ghunnah', 'ikhfa', 'lam_shamsiyyah'],
  iqlab: ['ikhfa', 'idghaam_ghunnah', 'ghunnah'],
};

const ALL_RULES = Object.keys(TAJWEED_COLORS) as TajweedRule[];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function buildQuestions(
  db: SQLiteDatabase,
  rule: TajweedRule,
  locale: LocaleCode = 'en',
  count = 5
): Promise<Question[]> {
  const t = (key: string, params?: Record<string, string | number>) =>
    translate(locale, key as TranslationKey, params);

  // Prefer short ayat: a rule is much easier to see in five words than fifty,
  // and short ayat also fit on screen without scrolling.
  const rows = await db.getAllAsync<{
    ayah_id: number;
    surah: number;
    ayah: number;
    text: string;
  }>(
    `SELECT DISTINCT a.id AS ayah_id, a.surah, a.ayah, a.text
       FROM tajweed tj
       JOIN ayahs a ON a.id = tj.ayah_id
      WHERE tj.rule = ?
        AND LENGTH(a.text) BETWEEN 20 AND 90
      ORDER BY RANDOM()
      LIMIT ?`,
    rule,
    count
  );

  if (!rows.length) return [];

  const ids = rows.map((r) => r.ayah_id);
  const spanRows = await db.getAllAsync<TajweedSpan & { ayah_id: number }>(
    `SELECT ayah_id, rule, start, end, confidence
       FROM tajweed
      WHERE ayah_id IN (${ids.map(() => '?').join(',')}) AND rule = ?
      ORDER BY start`,
    ...ids,
    rule
  );
  const byAyah = new Map<number, TajweedSpan[]>();
  for (const s of spanRows) {
    if (!byAyah.has(s.ayah_id)) byAyah.set(s.ayah_id, []);
    byAyah.get(s.ayah_id)!.push(s);
  }

  const correctLabel = t(`tajweed.${rule}`);
  const distractorRules = (CONFUSABLE[rule] ?? ALL_RULES.filter((r) => r !== rule)).slice(0, 3);
  const choices = shuffle([correctLabel, ...distractorRules.map((r) => t(`tajweed.${r}`))]);

  return rows.map((r) => ({
    prompt: t('learn.question.identify'),
    ayahText: r.text,
    reference: `${r.surah}:${r.ayah}`,
    spans: byAyah.get(r.ayah_id) ?? [],
    choices,
    answer: correctLabel,
    explanation: t(`tajweed.${rule}.desc`),
    revealRule: rule,
  }));
}
