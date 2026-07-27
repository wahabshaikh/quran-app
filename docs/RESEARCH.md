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

## 3. On-device recitation ASR — **Tilawa**

The brief mentioned "a local model by yazins". It is
[**`yazinsai/tilawa`**](https://github.com/yazinsai/tilawa) (formerly `offline-tarteel`),
and it is better than what I had assumed we'd have to build. My earlier note in this
section said the project could not be found; that was wrong, and the correction changes
the roadmap.

### What it is

Offline Qur'an **verse recognition**: feed it 16 kHz mono audio, get back `surah:ayah`.
Fully on-device, no network at inference.

| | |
|---|---|
| Model | Cyberistic `c2c-direct-mixed-tta`, base `nvidia/stt_ar_fastconformer_hybrid_large_pcd_v1.0` |
| Size | **88 MB** ONNX (int4 MatMul + int8 Conv/LayerNorm) |
| Output | CTC logprobs over a 1,025-token Arabic BPE vocab, **then re-ranked against actual Qur'anic text** |
| Latency | ~0.84 s average, Apple Silicon CPU |
| Benchmark | 100% / 100% / 100% recall / precision / seq-accuracy — on a **53-sample v1 benchmark** |
| Licence | SDK **MIT**; model **CC-BY-4.0** (NVIDIA base) |

The re-ranking against the mushaf is the key idea, and it is why this beats a generic
Whisper fine-tune at this task: the search space is 6,236 known strings, not open
vocabulary. The repo notes the model won a 20-approach bake-off that included Whisper
variants, pruned CTC and FastConformer sweeps (`lab/EXPERIMENTS.md`).

This supersedes the Whisper options I had listed
(`tarteel-ai/whisper-{tiny,base}-ar-quran`). Those remain the fallback if we ever need
open-vocabulary transcription rather than verse identification.

### Why it fits us specifically

- `@tilawa/core` is **pure TypeScript with zero native dependencies**. You inject an ONNX
  session behind a small `SessionRunner` interface, so the same package works in web,
  Node and React Native by swapping the runtime.
- It **explicitly supports React Native** via `onnxruntime-react-native`.
- The streaming API emits **`word_progress`** with `matched_indices` — word-level
  alignment inside a verse. That is exactly what memorisation checking and
  follow-along highlighting need, and I had assumed we'd have to build it ourselves.
- 88 MB is a clean fit for the "light by default, download later" requirement.

### Verified here

- `@tilawa/core` is on npm at **0.1.0** (the README documents v0.2.0 release assets, so
  npm trails the repo — pin carefully).
- Installed it and typechecked our integration against the real `.d.ts`, not the README.
- Confirmed it **resolves and bundles under Metro** — it is ESM-only (`exports.import`
  with no CJS fallback), which is a genuine RN resolution risk; it turned out fine.
- Integration lives at `apps/mobile/src/features/recitation/`. See `docs/RECITATION.md`.

### Not verified — needs a device

The 88 MB model is served from GitHub Releases, which this sandbox cannot reach, and
`onnxruntime-react-native` is a native module requiring a dev build (not Expo Go). So
inference is **type-verified but not runtime-verified**. Treat the integration as
reviewed scaffolding, not as working code, until someone runs it on hardware.

### Boundaries — important

Tilawa tells you **which verse** was recited and **how far through it** you are. It does
**not** grade pronunciation. It cannot tell you a madd ran four counts instead of two, or
that a qalqalah was too heavy.

So:

- **Memorisation checking** — high value, low risk. Ship it (v2.0).
- **Follow-along highlighting** — high value, low risk. Ship it (v2.0).
- **Tajweed grading** — still a research problem, and still out of scope. Shipping a
  wrong "your qalqalah is incorrect" verdict on scripture is worse than shipping nothing.

Also worth holding lightly: 100% on a 53-sample benchmark is a promising signal, not a
guarantee. Real use brings background noise, children's voices, non-Arab accents, varied
recitation speeds and different qirā'āt. We should build our own benchmark before making
any accuracy claim in the App Store listing.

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
