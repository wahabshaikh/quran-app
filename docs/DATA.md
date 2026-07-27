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
offline. Output: `apps/mobile/assets/db/quran.db` — currently **18.5 MB**.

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
| `tafsirs` | 122 | catalogue across 34 languages; text is downloaded |
| `reciters` | 13 | catalogue; audio is downloaded |

### Sources

| Data | Source | Licence |
|---|---|---|
| Uthmani text | [`fawazahmed0/quran-api`](https://github.com/fawazahmed0/quran-api) `ara-quranuthmanihaf` | via King Fahd Complex / Tanzil |
| Translations | same, 492 editions across 98 languages | per-edition |
| Transliteration | same, `ara-quran-la1` | Tanzil |
| Morphology | [`mustafa0x/quran-morphology`](https://github.com/mustafa0x/quran-morphology) | derived from the Quranic Arabic Corpus — **licence audit outstanding** |
| Word-by-word gloss | [`NoorBayan/Quranic`](https://github.com/NoorBayan/Quranic) | **MIT** |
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

Preferred face: **KFGQPC Uthmanic Script HAFS**. King Fahd Complex licences it for
free commercial redistribution with attribution (do not modify or resell the font;
do not attribute it to anyone else). Official zip was unreachable from the build
sandbox.

**Interim:** Amiri Quran (OFL) ships in `apps/mobile/assets/fonts/AmiriQuran.ttf`
and is enabled in `src/theme/fonts.ts`. It includes U+06DD so ayah markers render.
Swap to KFGQPC when the official file is obtained: drop `UthmanicHafs.ttf` in,
point `FONT_MAP` / `ARABIC_FONT` at it, attribute the Complex on the Sources screen.

---

## Tafsir

Source: [`spa5k/tafsir_api`](https://github.com/spa5k/tafsir_api) — **122 tafsirs across
34 languages**, static per-surah JSON. In English alone: Ibn Kathir, Al-Jalalayn,
Maarif-ul-Quran, Al-Mukhtasar, Asbab al-Nuzul, Tanwir al-Miqbas min Tafsir Ibn 'Abbas.

**The catalogue ships; the text downloads.** One tafsir is roughly 20 MB across 114
files (Ibn Kathir's Al-Baqarah alone is 2.5 MB), and there are 122 of them. Bundling even
one would nearly triple the app. So `quran.db` carries the `tafsirs` table — meaning the
picker works with the radio off — and a surah's commentary is fetched once and cached
forever.

Caching is best-effort by design (`src/features/tafsir.ts`): every filesystem call is
guarded, so a platform without a writable filesystem falls back to network-only rather
than taking the tab down. Tafsir is an optional layer; the core promise — Arabic,
translation, tajweed, review — never depended on it.

## Recitation audio

Source: [EveryAyah](https://everyayah.com), whose URL scheme
`{base}/{surah:03}{ayah:03}.mp3` has been stable for years and is what most Quran apps
use. **13 reciters** are catalogued in `quran.db`, chosen for range rather than count: a
murattal default (Alafasy), a slow *mu'allim* teaching pace for memorisation (Al-Husary),
mujawwad for listening (Al-Minshawi, Al-Husary), and a Warsh riwayah.

Nothing is bundled. A surah streams until you download it, then plays offline forever.
Downloads are sequential rather than parallel on purpose — EveryAyah is a free community
host and 286 parallel requests for Al-Baqarah would be both rude and rate-limited.

## Not yet sourced

- **Audio timestamps** — [EveryAyah](https://www.everyayah.com/) for recitation, QUL
  for per-word timings. Streamed and downloaded at runtime, never bundled.
- **KFGQPC Uthmanic HAFS font file** — licence confirmed free for commercial use with
  attribution; official download blocked from this environment. Amiri Quran (OFL) is
  the interim face.

### Word-by-word English gloss — done

Source: [`NoorBayan/Quranic`](https://github.com/NoorBayan/Quranic) `corpus/Quranic.rar`
(MIT). 77,429 word-level English glosses joined by `surah:ayah:word` into `words.gloss`.
Build asserts ≥70,000 glosses. Cached as `packages/quran-data/.cache/wbw-en-gloss.tsv`.

## Outstanding licensing work — blocks public release

- [x] **Mushaf font redistribution** — confirmed free for personal/commercial use with
      attribution to King Fahd Complex; do not modify or resell. File still outstanding
      (Amiri Quran interim).
- [x] **Word-by-word gloss** — MIT via NoorBayan/Quranic.
- [ ] **Morphology corpus licence (GPL risk).** `mustafa0x/quran-morphology` derives
      from the Quranic Arabic Corpus. Options: confirm the specific licence, replace
      with NoorBayan morphology (MIT, already fetched for gloss), or open-source the app.
      **Human decision required before App Store binary ships.**
- [ ] **Replace the placeholder default translation.** Yusuf Ali (1934) is bundled as a
      public-domain stand-in; we want Khattab or Abdel Haleem, with written permission.
