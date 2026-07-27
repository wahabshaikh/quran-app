/**
 * Tajweed rule engine.
 *
 * WHY THIS EXISTS
 * ---------------
 * The obvious move is to use a pre-computed tajweed dataset (e.g. cpfair/quran-tajweed).
 * We tried. Its character offsets are indexed into a specific 2017 snapshot of the
 * Tanzil Uthmani text, and against any other Uthmani encoding the offsets drift
 * *mid-ayah* — we measured only 921 of 4771 annotated ayat aligning exactly.
 * Colouring the Qur'an in the wrong places is worse than not colouring it at all.
 *
 * So instead we compute the rules against the exact text we ship. The output is
 * correct-by-construction: offsets can never drift, because there is only one text.
 *
 * SCOPE AND HONESTY
 * -----------------
 * This implements the rules that are *deterministic* from the written form. Each rule
 * is tagged with a confidence level:
 *
 *   'certain'  - follows mechanically from the orthography. Safe to display.
 *   'review'   - correct in the overwhelming majority of cases but has known
 *                exceptions that need a qualified reviewer before display.
 *
 * Only 'certain' rules are rendered with colour in v1. See docs/DATA.md.
 * Nothing here is a substitute for a teacher, and the app says so.
 */

// ---------------------------------------------------------------------------
// Arabic codepoints
// ---------------------------------------------------------------------------
const ALEF_WASLA = 'ٱ'; // ٱ
const SHADDA = 'ّ'; // ّ
const SUKUN = 'ْ'; // ْ
const SMALL_HIGH_SUKUN = 'ۡ'; // ۡ  (Uthmani sukun)
const FATHA = 'َ';
const DAMMA = 'ُ';
const KASRA = 'ِ';
const FATHATAN = 'ً';
const DAMMATAN = 'ٌ';
const KASRATAN = 'ٍ';
const SUPERSCRIPT_ALEF = 'ٰ'; // ٰ
const MADDAH_ABOVE = 'ٓ'; // ٓ
const ALEF = 'ا';
const WAW = 'و';
const YA = 'ي';
const NOON = 'ن';
const MEEM = 'م';
const LAM = 'ل';

// The Uthmani text also uses the "open" tanween forms from Arabic Extended-A.
// These are combining marks, not letters — missing them silently breaks every
// noon-sakinah rule, so they are listed explicitly.
const OPEN_FATHATAN = 'ࣰ';
const OPEN_DAMMATAN = 'ࣱ';
const OPEN_KASRATAN = 'ࣲ';

// Hamza is written decomposed in this encoding: أ is alef + U+0654, not U+0623.
const HAMZA_ABOVE = 'ٔ';
const HAMZA_BELOW = 'ٕ';

const TANWEEN = new Set([
  FATHATAN, DAMMATAN, KASRATAN,
  OPEN_FATHATAN, OPEN_DAMMATAN, OPEN_KASRATAN,
]);
const SHORT_VOWELS = new Set([FATHA, DAMMA, KASRA]);
const SUKUN_MARKS = new Set([SUKUN, SMALL_HIGH_SUKUN]);

/** Any combining mark that attaches to the preceding base letter. */
const DIACRITICS = new Set([
  ...TANWEEN,
  ...SHORT_VOWELS,
  ...SUKUN_MARKS,
  SHADDA,
  SUPERSCRIPT_ALEF,
  MADDAH_ABOVE,
  HAMZA_ABOVE,
  HAMZA_BELOW,
  'ٖ',
  'ٗ',
  '٘',
  'ٙ',
  'ٚ',
  'ٛ',
  'ٜ',
  'ٝ',
  'ٞ',
  'ٟ',
  'ۖ',
  'ۗ',
  'ۘ',
  'ۙ',
  'ۚ',
  'ۛ',
  'ۜ',
  '۝',
  '۞',
  '۟',
  '۠',
  'ۢ',
  'ۣ',
  'ۤ',
  'ۥ',
  'ۦ',
  'ۧ',
  'ۨ',
  '۪',
  '۫',
  '۬',
  'ۭ',
]);

// Letter groups for the noon-sakinah / tanween rules
const IDGHAAM_GHUNNAH = new Set([YA, NOON, MEEM, WAW]); // ينمو
const IDGHAAM_NO_GHUNNAH = new Set([LAM, 'ر']); // ل ر
const IQLAB = new Set(['ب']); // ب
const IZHAAR_PLAIN = new Set(['ء', 'أ', 'إ', 'ه', 'ع', 'ح', 'غ', 'خ']); // ء ه ع ح غ خ
const QALQALAH = new Set(['ق', 'ط', 'ب', 'ج', 'د']); // قطبجد
// Everything else (15 letters) triggers ikhfa.

const SUN_LETTERS = new Set([
  'ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س',
  'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن',
]);

// ---------------------------------------------------------------------------
// Letter segmentation: a "letter" is a base character plus its trailing marks.
// ---------------------------------------------------------------------------

/**
 * @param {string} text
 * @returns {{base: string, marks: string[], start: number, end: number}[]}
 *   `start`/`end` are codepoint offsets into `text`.
 */
export function segmentLetters(text) {
  const cp = [...text];
  const out = [];
  let i = 0;
  while (i < cp.length) {
    const ch = cp[i];
    if (DIACRITICS.has(ch)) {
      // Orphan mark (shouldn't happen in clean text) — attach to previous if possible.
      if (out.length) {
        out[out.length - 1].marks.push(ch);
        out[out.length - 1].end = i + 1;
      }
      i++;
      continue;
    }
    const letter = { base: ch, marks: [], start: i, end: i + 1 };
    i++;
    while (i < cp.length && DIACRITICS.has(cp[i])) {
      letter.marks.push(cp[i]);
      letter.end = i + 1;
      i++;
    }
    out.push(letter);
  }
  return out;
}

const isSpace = (l) => /\s/.test(l.base);
const hasSukun = (l) => l.marks.some((m) => SUKUN_MARKS.has(m));
const hasShadda = (l) => l.marks.includes(SHADDA);
const hasTanween = (l) => l.marks.some((m) => TANWEEN.has(m));
/** A letter with no vowel mark at all is sākin in Uthmani orthography. */
const isBare = (l) => l.marks.every((m) => !SHORT_VOWELS.has(m) && !TANWEEN.has(m));

/**
 * Sākin = carries no vowel of its own.
 *
 * Critically, the Uthmani text usually writes noon sākinah with *no mark at all*
 * rather than an explicit sukūn (مِن قَبۡلِكَ, يُنفِقُونَ). Requiring an explicit
 * sukūn here misses the overwhelming majority of cases.
 */
const isSakin = (l) =>
  !l.marks.some((m) => SHORT_VOWELS.has(m) || TANWEEN.has(m) || m === SHADDA);

/** Hamza, however it is written — precomposed or as a carrier + hamza mark. */
const isHamza = (l) =>
  ['ء', 'أ', 'إ', 'ؤ', 'ئ'].includes(l.base) ||
  l.marks.includes(HAMZA_ABOVE) ||
  l.marks.includes(HAMZA_BELOW);

/** A bare alef / alef maqsura carrying nothing is a silent seat, not a consonant. */
const isSilentSeat = (l) =>
  (l.base === ALEF || l.base === 'ى') && l.marks.length === 0;

/** Next non-space letter after index i. */
function nextLetter(letters, i) {
  for (let j = i + 1; j < letters.length; j++) {
    if (!isSpace(letters[j])) return { letter: letters[j], index: j };
  }
  return null;
}

/**
 * Next letter that is actually pronounced as a consonant — skips spaces and the
 * silent alef that carries tanwīn fatḥ (أَحَدࣰا), which would otherwise be
 * mistaken for an izhār trigger.
 */
function nextConsonant(letters, i) {
  for (let j = i + 1; j < letters.length; j++) {
    const l = letters[j];
    if (isSpace(l) || isSilentSeat(l)) continue;
    return { letter: l, index: j };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------

/**
 * Compute tajweed spans for one ayah.
 *
 * @param {string} text  the exact ayah text that will be rendered
 * @param {{isAyahStart?: boolean}} [opts]
 * @returns {{rule: string, start: number, end: number, confidence: 'certain'|'review'}[]}
 */
export function annotateAyah(text, opts = {}) {
  const letters = segmentLetters(text);
  /** @type {{rule:string,start:number,end:number,confidence:string}[]} */
  const spans = [];
  const add = (rule, start, end, confidence) => {
    if (end > start) spans.push({ rule, start, end, confidence });
  };

  for (let i = 0; i < letters.length; i++) {
    const L = letters[i];
    if (isSpace(L)) continue;

    // -- Hamzat al-wasl -----------------------------------------------------
    // Silent when connecting from a previous word. At the very start of
    // recitation it IS pronounced, so the first letter of an ayah is excluded.
    if (L.base === ALEF_WASLA) {
      const isFirst = !letters.slice(0, i).some((x) => !isSpace(x));
      if (!isFirst) add('hamzat_wasl', L.start, L.end, 'certain');

      // -- Lam shamsiyyah / qamariyyah -------------------------------------
      // ٱل followed by a sun letter carrying shadda → the lām is assimilated.
      const lam = letters[i + 1];
      if (lam && lam.base === LAM) {
        const after = letters[i + 2];
        if (after && SUN_LETTERS.has(after.base) && hasShadda(after)) {
          add('lam_shamsiyyah', lam.start, lam.end, 'certain');
        }
      }
      continue;
    }

    // -- Ghunnah ------------------------------------------------------------
    // Nūn or mīm carrying shadda is held with nasalisation for two counts.
    // Purely orthographic, no exceptions.
    if ((L.base === NOON || L.base === MEEM) && hasShadda(L)) {
      add('ghunnah', L.start, L.end, 'certain');
      continue;
    }

    // -- Qalqalah -----------------------------------------------------------
    // One of قطبجد carrying sukūn. Also applies at a stop, which we do not
    // mark here because it depends on where the reciter pauses.
    if (QALQALAH.has(L.base) && hasSukun(L)) {
      add('qalqalah', L.start, L.end, 'certain');
      continue;
    }

    // -- Noon sākinah and tanwīn -------------------------------------------
    const carriesNoonSound = (L.base === NOON && isSakin(L)) || hasTanween(L);
    if (carriesNoonSound) {
      const nxt = nextConsonant(letters, i);
      if (nxt) {
        const b = nxt.letter.base;
        // The span covers the trigger; the following letter is included for
        // idghaam/iqlab because the two sounds merge into one.
        if (isHamza(nxt.letter) || IZHAAR_PLAIN.has(b)) {
          // izhaar = pronounced clearly; nothing to highlight.
        } else if (IQLAB.has(b)) {
          add('iqlab', L.start, nxt.letter.end, 'review');
        } else if (IDGHAAM_GHUNNAH.has(b)) {
          add('idghaam_ghunnah', L.start, nxt.letter.end, 'review');
        } else if (IDGHAAM_NO_GHUNNAH.has(b)) {
          add('idghaam_no_ghunnah', L.start, nxt.letter.end, 'review');
        } else {
          add('ikhfa', L.start, nxt.letter.end, 'review');
        }
      }
      continue;
    }

    // -- Meem sākinah -------------------------------------------------------
    if (L.base === MEEM && isSakin(L)) {
      const nxt = nextConsonant(letters, i);
      if (nxt) {
        if (nxt.letter.base === MEEM) add('idghaam_shafawi', L.start, nxt.letter.end, 'review');
        else if (nxt.letter.base === 'ب') add('ikhfa_shafawi', L.start, nxt.letter.end, 'review');
      }
      continue;
    }

    // -- Madd ---------------------------------------------------------------
    // Natural madd: a madd letter (ا و ي bare, or superscript alef) preceded by
    // its matching short vowel → held two counts.
    const prev = letters[i - 1];
    const isMaddLetter =
      (L.base === ALEF && isBare(L)) ||
      (L.base === WAW && isBare(L) && prev && prev.marks.includes(DAMMA)) ||
      (L.base === YA && isBare(L) && prev && prev.marks.includes(KASRA));
    const hasSuperscriptAlef = L.marks.includes(SUPERSCRIPT_ALEF);

    if (isMaddLetter || hasSuperscriptAlef) {
      // Madd is *lengthened* further when followed by hamza or a shadda/sukun.
      const nxt = nextLetter(letters, i);
      const followedByHamza = nxt && ['ء', 'أ', 'إ', 'ؤ', 'ئ'].includes(nxt.letter.base);
      const hasMaddahMark = L.marks.includes(MADDAH_ABOVE);

      if (hasMaddahMark || followedByHamza) {
        // 4-5 counts. Distinguishing muttasil (same word) from munfasil
        // (across words) needs word boundaries — flagged for review.
        const sameWord = nxt && nxt.index === i + 1;
        add(sameWord ? 'madd_muttasil' : 'madd_munfasil', L.start, L.end, 'review');
      } else if (nxt && hasShadda(nxt.letter)) {
        add('madd_6', L.start, L.end, 'review');
      } else {
        add('madd_2', L.start, L.end, 'certain');
      }
    }
  }

  return spans.sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Rules we are confident enough to render with colour in v1. */
export const CERTAIN_RULES = new Set([
  'hamzat_wasl',
  'lam_shamsiyyah',
  'ghunnah',
  'qalqalah',
  'madd_2',
]);
