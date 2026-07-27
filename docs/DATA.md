# Data

Everything the app knows about the Qur'an, where it came from, and how it is built.

## The two databases

| DB | Where | Written by | Why separate |
|---|---|---|---|
| `quran.db` | bundled asset, read-only | the build pipeline | Replaced wholesale on every app update. Never migrated. |
| `sanad-user.db` | app documents dir | the app at runtime | The user's progress. Must survive every content update untouched. |

Shipping a new `quran.db` can never endanger a user's memorisation history, because
they do not share a file. This is worth the small amount of extra plumbing.

## Building `quran.db`

```bash
node packages/quran-data/scripts/build-db.mjs
```

Downloads are cached in `packages/quran-data/.cache/`, so re-runs are fast and work
offline. Output: `apps/mobile/assets/db/quran.db` — currently **17.7 MB**.

Metro must be told `.db` is an asset (`metro.config.js` does this), and the app loads it
via `SQLiteProvider assetSource={{ assetId: require('../assets/db/quran.db') }}`.

### Contents

| Table | Rows | Notes |
|---|---|---|
| `ayahs` | 6,236 | `id` is the canonical 1–6236 index, so ordering is free |
| `surahs` | 114 | |
| `surah_names` | 1,140 | 10 languages |
| `translations` | 6,236 | one bundled edition; more are downloads |
| `transliterations` | 6,236 | |
| `words` | 77,429 | root, lemma, part of speech — powers the word inspector |
| `tajweed` | 97,792 | character spans, computed (see below) |
| `editions` | 492 | the full catalogue, so the download UI works offline |

### Sources

| Data | Source | Licence |
|---|---|---|
| Uthmani text | [`fawazahmed0/quran-api`](https://github.com/fawazahmed0/quran-api) `ara-quranuthmanihaf` | via King Fahd Complex / Tanzil |
| Translations | same, 492 editions across 98 languages | per-edition |
| Transliteration | same, `ara-quran-la1` | Tanzil |
| Morphology | [`mustafa0x/quran-morphology`](https://github.com/mustafa0x/quran-morphology) | derived from the Quranic Arabic Corpus — **licence audit outstanding** |
| Surah metadata | [`quran-json`](https://www.npmjs.com/package/quran-json), vendored to `packages/quran-data/vendor/surahs.json` | MIT |

The build **cross-checks** the two independent sources: if the ayah count derived from
the text disagrees with the metadata for any surah, the build fails rather than shipping
a silently wrong mushaf.

---

## Tajweed: why it is computed, not imported

The obvious approach is to import a pre-computed dataset. The best-known one is
[`cpfair/quran-tajweed`](https://github.com/cpfair/quran-tajweed), which has excellent
character-range annotations for the full rule set.

**We tried it and rejected it, for a specific measured reason.**

Its offsets index into one particular 2017 snapshot of the Tanzil Uthmani text. Against
any other Uthmani encoding the offsets drift *within* an ayah, because the encodings
differ in how many codepoints they use for the same word. We tested nine Arabic editions
using an anchor check — `hamzat_wasl` must land on ٱ, `lam_shamsiyyah` on ل — and the
best scored **40.55%**. Only 921 of 4,771 annotated ayat aligned exactly.

Colouring the wrong letters of the Qur'an is worse than colouring none of them.

So `packages/quran-data/scripts/tajweed-engine.mjs` computes the rules from the exact
text we ship. Offsets cannot drift, because there is only one text.

### What the engine handles

Three encoding details in the Uthmani text break naive implementations, and each one was
found by looking at real output rather than by reading a spec:

1. **Noon sākinah is usually written bare** — no explicit sukūn (`مِن قَبۡلِكَ`,
   `يُنفِقُونَ`). Requiring an explicit sukūn misses the overwhelming majority of cases.
   A letter with no vowel mark is sākin.
2. **Uthmani uses "open" tanwīn** from Arabic Extended-A (U+08F0–08F2), not just the
   familiar U+064B–064D. Missing these silently kills every tanwīn-triggered rule.
3. **Hamza is decomposed** — `أ` is alef + U+0654, not U+0623. Matching precomposed
   hamza alone makes izhār look like it fires everywhere.

### Confidence levels

Every span is tagged:

- **`certain`** — follows mechanically from the orthography. Coloured by default:
  `hamzat_wasl`, `lam_shamsiyyah`, `ghunnah`, `qalqalah`, `madd_2`.
- **`review`** — correct in the overwhelming majority of cases but with known exceptions.
  Computed and stored, but behind an advanced toggle until a qualified reviewer signs
  off: the noon/meem rules and the longer madds.

### Output, and the regression canary

```
madd_2              49,832     ikhfa                6,431
hamzat_wasl         13,252     lam_shamsiyyah       5,152
ghunnah              7,342     idghaam_ghunnah      3,878
qalqalah             3,415     idghaam_no_ghunnah   1,013
madd_muttasil        3,092     idghaam_shafawi        832
madd_munfasil        2,253     ikhfa_shafawi          496
madd_6                 534     iqlab                  270
```

**Iqlab is the canary.** It occurs in a small, well-known, fixed number of places in the
whole Qur'an — roughly 270 — because it needs noon sākinah or tanwīn followed by exactly
one letter (ب). Our engine produces **270**. The build asserts this stays in 250–300; if
it drifts, diacritic handling has regressed. Cheap check, very high signal.

---

## Fonts

The mushaf face (KFGQPC Uthmanic Script HAFS) is **licensed and not in this repo**.

`src/theme/fonts.ts` gates it: `ARABIC_FONT` is `undefined`, `FONT_MAP` is empty, and all
Qur'anic text spreads `arabicFontStyle`. The app runs today using the platform Arabic
face — correct, but not the mushaf shape people know.

To enable: drop `UthmanicHafs.ttf` into `apps/mobile/assets/fonts/`, uncomment the two
lines in `fonts.ts`, done. No other file changes.

---

## Not yet sourced

- **Word-by-word English gloss** — needed for WBW reader mode and the Studio's
  word-highlight style. [QUL](https://qul.tarteel.ai/) has it. Ship as a downloadable
  pack, not in the base bundle. Until then the word inspector shows root/lemma/POS,
  which is already useful.
- **Audio + timestamps** — [EveryAyah](https://www.everyayah.com/) for recitation, QUL
  for per-word timings. Streamed and downloaded at runtime, never bundled.

## Outstanding licensing work — blocks public release

- [ ] Audit the morphology corpus licence (GPL contamination risk).
- [ ] Replace the placeholder default translation. Yusuf Ali (1934) is bundled as a
      public-domain stand-in; we want Khattab or Abdel Haleem, with written permission.
- [ ] Confirm redistribution terms for the mushaf font.
