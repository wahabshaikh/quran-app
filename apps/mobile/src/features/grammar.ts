/**
 * Turns morphology codes into language a human can read.
 *
 * HOW THE DATA IS ACTUALLY SHAPED (verified against the built database, not
 * assumed from a spec — the first version of this file got it wrong):
 *
 *   pos       is only ever N, V or P — noun, verb, or *particle*. `P` does NOT
 *             mean preposition; that would mislabel لَا as a preposition.
 *   features  carries the fine-grained category and everything else, as a
 *             mixture of pipe- and space-separated tokens, one group per
 *             segment of the word:
 *
 *   ذَٰلِكَ        N   DEM|LEM:ذا|MS DIST|SUFF|LEM:ل ADDR|SUFF|M
 *   لَا           P   NEG|LEM:لا|FAM:إِنّ
 *   فِيهِ         P   P|LEM:فِي PRON|SUFF|3MS
 *   لِّلْمُتَّقِينَ  N   P|PREF|LEM:ل DET|PREF|LEM:ال ACT_PCPL|VF:8|ROOT:وقي|LEM:مُتَّقي|MP|GEN
 *
 * So the readable part of speech is the *fine* category when present, falling
 * back to the coarse tag.
 *
 * Everything here is presentation only; the stored data is untouched.
 *
 * NOTE: this describes Arabic grammar, not rulings, so it is lower risk than
 * tajweed — but it still wants a reviewer's eye before release (AGENTS.md #2).
 */

/** Coarse tag → fallback label. */
const COARSE: Record<string, string> = {
  N: 'noun',
  V: 'verb',
  P: 'particle',
};

/**
 * Fine-grained category codes, in priority order — the first one found wins,
 * because a word tagged `ACT_PCPL|...|DET` is best described as a participle.
 */
const FINE: [string, string][] = [
  ['ACT_PCPL', 'active participle'],
  ['PASS_PCPL', 'passive participle'],
  ['VN', 'verbal noun'],
  ['ADJ', 'adjective'],
  ['PN', 'proper noun'],
  ['DEM', 'demonstrative'],
  ['REL', 'relative pronoun'],
  ['PRON', 'pronoun'],
  ['NEG', 'negative particle'],
  ['INTG', 'question particle'],
  ['COND', 'conditional particle'],
  ['CONJ', 'conjunction'],
  ['SUB', 'subordinating conjunction'],
  ['EMPH', 'emphasis particle'],
  ['PRP', 'purpose particle'],
  ['VOC', 'vocative particle'],
  ['RES', 'restriction particle'],
  ['EXP', 'exceptive particle'],
  ['CERT', 'certainty particle'],
  ['PRO', 'prohibition particle'],
  ['ACC', 'accusative particle'],
  ['INC', 'inceptive particle'],
  ['AMD', 'amendment particle'],
  ['SUR', 'surprise particle'],
  ['RET', 'retraction particle'],
  ['AVR', 'aversion particle'],
  ['ANS', 'answer particle'],
  ['EQ', 'equalisation particle'],
  ['EXH', 'exhortation particle'],
  ['SUP', 'supplemental particle'],
  ['INL', 'disconnected letters'],
  ['T', 'time adverb'],
  ['LOC', 'place adverb'],
  ['IMPV', 'command'],
];

/** Splits a raw feature string into individual codes. */
function tokenise(features: string): string[] {
  return features
    .split(/[|\s]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/**
 * The readable part of speech.
 *
 * Takes `features` too, because the coarse tag alone is not enough — and
 * getting this wrong turns a negation into a preposition.
 */
export function describePos(pos: string, features = ''): string {
  const codes = new Set(tokenise(features).map((c) => c.toUpperCase()));

  // A bare `P` inside the features of a P-tagged word does mean preposition.
  if (pos === 'P' && codes.has('P')) return 'preposition';

  for (const [code, label] of FINE) {
    if (codes.has(code)) return label;
  }
  return COARSE[pos?.trim().toUpperCase()] ?? (pos ? pos.toLowerCase() : '');
}

/**
 * Feature codes → plain English.
 *
 * Cases carry a short "what it does" note, because that is the single most
 * useful thing for someone reading the Qur'an: it tells you the word's job in
 * the sentence, which is most of what understanding the meaning requires.
 */
const FEATURES: Record<string, string> = {
  // Case — the word's job in the sentence
  NOM: 'nominative (the doer)',
  ACC: 'accusative (the object)',
  GEN: 'genitive (after a preposition or possessive)',

  // Gender + number, combined forms first
  MS: 'masculine singular',
  FS: 'feminine singular',
  MD: 'masculine dual',
  FD: 'feminine dual',
  MP: 'masculine plural',
  FP: 'feminine plural',
  M: 'masculine',
  F: 'feminine',
  S: 'singular',
  D: 'dual',
  P: 'plural',

  // Person + gender + number, as they appear on pronouns
  '1S': 'I', '1P': 'we',
  '2MS': 'you (m. sg.)', '2FS': 'you (f. sg.)',
  '2MP': 'you (m. pl.)', '2FP': 'you (f. pl.)', '2D': 'you (two)',
  '3MS': 'he / it', '3FS': 'she / it',
  '3MP': 'they (m.)', '3FP': 'they (f.)', '3D': 'they (two)',

  // Verb aspect and voice
  PERF: 'past tense',
  IMPF: 'present/future tense',
  IMPV: 'command',
  ACT: 'active',
  PASS: 'passive',

  // State
  DET: 'definite',
  INDEF: 'indefinite',

  // Demonstrative distance
  DIST: 'distant ("that")',
  ADDR: 'addressed to you',
};

/** Verb form patterns, e.g. `VF:8` → form VIII. */
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const FORM_MEANING: Record<number, string> = {
  1: 'basic', 2: 'intensive/causative', 3: 'mutual', 4: 'causative',
  5: 'reflexive of II', 6: 'mutual reflexive', 7: 'passive/reflexive',
  8: 'reflexive', 9: 'colours and defects', 10: 'seeking or considering',
};

/** Codes that are structural, or shown as their own labelled field elsewhere. */
const SKIP = /^(PREF|SUFF|STEM|LEM:|ROOT:|FAM:)/;

/**
 * Renders a feature string as a readable, deduplicated list.
 *
 * Two things matter here beyond lookup:
 *
 *  - The raw string concatenates every segment, so codes repeat. Showing
 *    "masculine · masculine" back at the reader looks broken.
 *  - A specific code subsumes a general one. When both `MS` and `M` are
 *    present, "masculine singular · masculine" is noise — keep the specific.
 */
export function describeFeatures(features: string): string {
  if (!features) return '';

  const codes = tokenise(features).filter((c) => !SKIP.test(c));
  const upper = codes.map((c) => c.toUpperCase());
  const present = new Set(upper);

  // Drop the general when the specific is present.
  const subsumed = new Set<string>();
  for (const specific of ['MS', 'FS', 'MD', 'FD', 'MP', 'FP']) {
    if (present.has(specific)) {
      subsumed.add(specific[0]); // M or F
      subsumed.add(specific[1]); // S, D or P
    }
  }
  for (const person of ['1S', '1P', '2MS', '2FS', '2MP', '2FP', '3MS', '3FS', '3MP', '3FP']) {
    if (present.has(person)) {
      subsumed.add('M');
      subsumed.add('F');
      subsumed.add('S');
      subsumed.add('P');
    }
  }

  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of codes) {
    const code = raw.toUpperCase();

    // Verb form, e.g. VF:8
    const vf = /^VF:(\d+)$/.exec(code);
    if (vf) {
      const n = Number(vf[1]);
      const label = `form ${ROMAN[n] ?? n}${FORM_MEANING[n] ? ` (${FORM_MEANING[n]})` : ''}`;
      if (!seen.has(label)) {
        seen.add(label);
        out.push(label);
      }
      continue;
    }

    if (subsumed.has(code)) continue;

    const label = FEATURES[code];
    if (!label || seen.has(label)) continue;
    seen.add(label);
    out.push(label);
  }

  return out.join(' · ');
}

/** Whether there is anything worth showing for this word. */
export function hasGrammar(word: { pos?: string | null; features?: string | null }): boolean {
  return Boolean(
    describePos(word.pos ?? '', word.features ?? '') || describeFeatures(word.features ?? '')
  );
}
