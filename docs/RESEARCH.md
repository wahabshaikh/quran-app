# Research

> Living document. Every agent that learns something material about the market,
> the data, or the constraints should append here with a date.

Last updated: 2026-07-27

---

## 1. Competitive landscape

Surveyed the Quran app market to find the gap we fill and — critically — to avoid
building something Apple will reject as a duplicate.

| App | Strength | Weakness / gap for us |
|---|---|---|
| **Quran.com** (app + web) | Huge free library: translations, tafsir, WBW, reciters. Ad-free, non-profit. | A *reference*, not a *teacher*. No pedagogy, no retention loop, no tajweed instruction. You must already know what you're doing. |
| **Tarteel AI** | Best-in-class AI recitation listening; flags mistakes in real time. Also runs QUL (open data). | Subscription-gated. Memorisation-centric; light on *meaning* and *grammar*. Requires network for AI. |
| **QariAI** | Most granular tajweed ASR (claims 24 rules at letter level, mouth-position hints). | Narrow: correction tool, not a daily learning path. Paid. |
| **Muslim Pro** | Massive distribution, all-in-one lifestyle. | Ads + subscription; Quran reader is shallow. Has had privacy controversies. |
| **Ayat** (King Saud Univ.) | Six classical tafsirs, scanned mushafs, free. | Dated UX; scholarly-desktop feel; not a habit product. |
| **Quranly** | Habit/streak framing for daily reading. | Tracking only — it counts what you read, it doesn't teach it. |
| **Learn Quran Tajwid** | Genuinely good structured tajweed course. | Isolated from actual mushaf reading; you learn rules, then leave the app to read. |
| **Duolingo** (the inspiration, not a competitor) | The retention loop: short lessons, streaks, immediate feedback, ruthless onboarding. | Its psychology (lives, shame notifications, leaderboards) is *wrong* for scripture. See `DESIGN.md`. |

### The gap we're building into

Every incumbent is **one** of: a reader, a memoriser, a tajweed drill, or a habit tracker.
Nobody joins them into a single daily loop where *reading the ayah teaches you to
pronounce it, understand its grammar, and remember it* — and nobody has done it with
design quality a non-technical grandparent and a nine-year-old can both use.

Our one-line position:

> **Sanad is the daily practice that turns reading the Qur'an into understanding it.**

### App Store rejection risk (Guideline 4.3 — Spam/Duplicate)

Apple rejects "another Quran app" that is a reskinned reader. Our defences, in order
of weight:

1. **Distinct core loop** — a graded daily lesson that fuses tajweed + morphology +
   meaning + recall. Not a mushaf with a streak counter bolted on.
2. **Distinct feature nobody has** — the Share Studio (see `docs/STUDIO.md`), which is
   a real, separately valuable product surface.
3. **Distinct name and visual identity** — see `BRAND.md`. Not green, no owl, no
   mosque-silhouette-at-sunset cliché.
4. **Original content** — our tajweed lesson scripts, grammar explanations, and
   curriculum are written for this app, not scraped.

---

## 2. Data sources

The app must work fully offline, so everything below is **bundled or downloadable**,
never a runtime API dependency for core reading.

### Confirmed available and verified (2026-07-27)

| Data | Source | Format | Size | Licence note |
|---|---|---|---|---|
| Arabic Uthmani (Hafs) | [`fawazahmed0/quran-api`](https://github.com/fawazahmed0/quran-api) `editions/ara-quranuthmanihaf.json` | `{chapter, verse, text}` × 6236 | ~1.5 MB | Sourced from King Fahd Complex / Tanzil |
| **Tajweed annotations** | [`cpfair/quran-tajweed`](https://github.com/cpfair/quran-tajweed) | JSON array; per-ayah `annotations: [{rule, start, end}]` character ranges | 5.5 MB | MIT |
| **Morphology / grammar** | [`mustafa0x/quran-morphology`](https://github.com/mustafa0x/quran-morphology) | TSV `sura:ayah:word:seg \t text \t POS \t features` with `ROOT:`, `LEM:`, case, gender | 6.3 MB | Derived from Quranic Arabic Corpus (GPL-ish — **verify before ship**) |
| Translations | `fawazahmed0/quran-api` `editions/*.json` | **492 editions, 98 languages** | ~1.5 MB each | Per-edition; mostly qurancomplex.gov.sa / Tanzil |
| Transliteration | [`quran-json`](https://www.npmjs.com/package/quran-json) (npm) `quran_transliteration.json` | per-verse Latin | ~2 MB | From Tanzil `en.transliteration` |
| Surah metadata | `quran-json` npm `dist/chapters/{lang}/` | names, revelation place, counts, in 11 languages | small | — |

Tajweed rule vocabulary observed in the cpfair set: `hamzat_wasl`, `lam_shamsiyyah`,
`madd_2`, `madd_246`, `madd_6`, `madd_muttasil`, `madd_munfasil`, `ghunnah`, `idgham_*`,
`ikhfa`, `iqlab`, `qalqalah`, `silent`, plus pause marks and sajdah.

This is the single most valuable find: **character-range tajweed data means we can
colour the mushaf *and* generate tajweed drills from real ayat**, without hand-authoring.

### Blocked in this build environment (available in normal environments)

- `api.quran.com` — blocked by the sandbox network allowlist.
- `qul.tarteel.ai` (Quranic Universal Library) — blocked here, but it is the best
  long-term source: WBW glosses, audio timestamps, multiple scripts, curated exports.
  **Use QUL for the word-by-word gloss pack in v1.1.**
- `everyayah.com` — audio. Streamed/downloaded at runtime by users, never bundled.

### Not yet sourced

- **Word-by-word English gloss.** Needed for the WBW reader mode and the Studio's
  word-highlight style. Plan: pull from QUL when network permits; ship as a
  downloadable pack, not in the base bundle. Until then the reader shows
  root + lemma + part-of-speech from the morphology data, which is already useful.
- **Audio timestamps** (per-word timing for karaoke highlighting). QUL has these.

---

## 3. On-device recitation ASR

The brief mentioned "a local model by yazins … really good for transcribing."

**I could not verify a model or project by that name.** Searches for
`yazin` / `yazeed` + Quran ASR returned nothing matching. Flagging this rather than
guessing — @wahabshaikh, if you have a link, drop it in this file and we'll evaluate it.

What I *did* verify exists and is usable:

- **`tarteel-ai/whisper-base-ar-quran`** and **`whisper-tiny-ar-quran`** on Hugging Face —
  Whisper fine-tuned on the Tarteel EveryAyah dataset, Quranic Arabic specifically.
  Tiny/base are the realistic on-device sizes.
- **`OdyAsh/faster-whisper-base-ar-quran`** — CTranslate2 conversion, notably faster.
- `IJyad/whisper-large-v3-Tarteel` — far too large for a phone; useful only server-side.

Practical read for us: transcription ≠ tajweed grading. Whisper gives you *which words*
were said, which is enough for **memorisation checking** (did you recite the ayah
correctly, in order, without skipping) — and that is the high-value, low-risk feature.
Letter-level tajweed *grading* is a research problem; shipping a wrong "your qalqalah is
incorrect" verdict on scripture is worse than shipping nothing. See `ROADMAP.md` v2.

Deployment path when we get there: `whisper-tiny/base-ar-quran` → ONNX or GGML →
`whisper.rn` / ExecuTorch, as a **downloadable pack** (~40–75 MB), never in the base app.

---

## 4. Technical constraints discovered

### Remotion does not run in React Native — confirmed

Remotion's own docs state React Native support is **not planned**, because the
re-render-every-frame model can't hit acceptable performance outside the web.

This is not a blocker; it's a clarifier. The Share Studio is therefore a **web app**,
which is *better* for the stated marketing goal:

- a shareable link with **zero install friction** — the whole point of a growth surface;
- real server-side rendering quality (`@remotion/renderer` / Lambda), not a phone
  encoder;
- one codebase, works from a designer's laptop or a phone browser.

The mobile app gets a *lightweight* share path instead (`react-native-view-shot` →
still image / short clip), and deep-links to the Studio for full video. See `STUDIO.md`.

`@remotion/skia` exists and makes React Native Skia a first-class Remotion target — but
that renders *in Remotion (web/node)* using Skia, it does not run Remotion on a phone.

### Environment

- Expo SDK **57**, React Native **0.86**, React **19.2** (scaffolded and verified).
- Node 22, npm 10.

---

## 5. Open questions

- [ ] Licence audit on the morphology corpus before public release (GPL contamination risk).
- [ ] Which default translation to bundle? Needs to be unambiguously redistributable.
      Candidates: Abdel Haleem, Saheeh International, Dr. Mustafa Khattab (Clear Quran).
      **Get written permission or pick a public-domain/CC one.**
- [ ] Confirm the "yazins" ASR model reference.
- [ ] Scholarly review partner for tajweed lesson content — non-negotiable before ship.

---

## Sources

- [5 Best Quran Apps in 2026 — RecitID](https://recitid.ai/guides/best-quran-apps)
- [Best Quran Apps in 2026 — Nafs](https://www.getnafs.com/blog/quran-apps-comparison-2026/)
- [Quran App Comparison 2026 — QariAI](https://qariai.app/quran-app-comparison-2026)
- [Quranic Universal Library (QUL)](https://qul.tarteel.ai/)
- [TarteelAI/quranic-universal-library](https://github.com/TarteelAI/quranic-universal-library)
- [cpfair/quran-tajweed](https://github.com/cpfair/quran-tajweed)
- [tarteel-ai on Hugging Face](https://huggingface.co/tarteel-ai)
- [tarteel-ai/whisper-base-ar-quran](https://huggingface.co/tarteel-ai/whisper-base-ar-quran)
- [Remotion — React Native support](https://www.remotion.dev/docs/react-native)
- [Remotion — @remotion/skia](https://www.remotion.dev/docs/skia)
- [quranwbw.com](https://www.quranwbw.com/about)
