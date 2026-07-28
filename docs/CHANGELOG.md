# Changelog

Append an entry every time you ship something. Newest first. Keep it factual — this is
how the next agent (and the next release note) finds out what happened.

Format: `## [version] — YYYY-MM-DD`, then Added / Changed / Fixed / Known issues.

---

## [0.3.1] — 2026-07-28 — MVP scope cut + habit/download fixes

Trimmed half-baked and post-v1 surfaces from the shipping UI, and fixed launch bugs in
wird progress, downloads, and review copy. `tsc` clean; web export bundles.

### Removed from v1 UI

- **Tafsir** — study tab and Downloads section (roadmap: not in v1). Module kept for later.
- **Make a video** — ayah sheet no longer opens the unfinished Studio URL.
- **Learn units 2–3** — only Unit 1 ships; later units teach rules still gated behind
  scholarly review / default colour set.
- **Sources entries** for tafsir catalogue and tilawa v2 model (not shipping).

### Fixed

- **Wird progress** counted any ayat scrolled today and advanced the cursor on skim;
  now tracks unique portion ayahs and advances the cursor only when the portion is done.
- **Daily ayat_read** no longer increments repeatedly for the same ayah.
- **Cross-surah wird label** no longer shows nonsense ranges like `280–5`.
- **Downloads translations** filtered with locale language name (`English`), not `'en'`
  (which returned an empty list).
- **Reciters hint** no longer promises full-surah downloads from the reader.
- **Review** finished/empty copy and deck-size footer no longer misuse wird/due strings.
- **Lesson quizzes** receive the UI locale; non-v1 lessons refuse to open.
- **Bismillah** renders through `<AyahText>`; ayah a11y mentions long-press.
- Reminder notification body is localisable via `reminders.body`.

### Known issues (still block a real App Store submit)

- Scholarly review of Unit 1 + tajweed/grammar copy (`docs/REVIEW-PACKET.md`).
- Morphology GPL decision; Yusuf Ali placeholder translation permission.
- Public HTTPS privacy policy URL; device VoiceOver / Dynamic Type pass.
- Physical-device QA (Expo Go on App Store is behind SDK 57 — use simulator / `eas go`).

---

## [0.3.0] — 2026-07-27 — App Store MVP readiness

Closes the Priority-0 gaps that an agent can finish before submission. Human gates
remain: scholarly sign-off (`docs/REVIEW-PACKET.md`), morphology GPL decision, and a
permissioned modern translation.

### Added

- **Word-by-word English gloss** — 77,429 glosses from NoorBayan/Quranic (MIT) in
  `words.gloss`. Shown under each word on the study screen and in the ayah sheet.
  Build asserts ≥70k coverage.
- **Scholarly review packet** — `docs/REVIEW-PACKET.md` exports every curriculum body,
  tajweed description, grammar gloss, and `review`-confidence rule for a human reviewer.
- **Brand identity assets** — illuminated chain-link / ayah-marker icon on deep ink
  (1024 icon, splash, adaptive layers, favicon).
- **Arabic typeface** — Amiri Quran (OFL) bundled as an interim mushaf-capable face;
  KFGQPC licence confirmed free for commercial use with attribution (file still to swap in).
- **Privacy policy** — `docs/PRIVACY.md` + in-app `app/privacy.tsx`.
- **Sources & licences** — `app/sources.tsx`, linked from You.
- **App Store metadata** — `docs/APP_STORE.md` (description, keywords, privacy nutrition
  labels, screenshot brief, review notes).
- **Downloads screen** — translations (user DB), reciters, tafsirs.
- **Daily reminders** — local notification at a chosen hour; onboarding + You UI.
- **Rukhsah** — 2/month auto-applied to a missed day; optional chain pause (never asks why).
- **Share ayah as image** — parchment card via `react-native-view-shot` + `expo-sharing`.
- **Tajweed labels** — colourblind / learning abbreviations above coloured spans when
  the setting is on.
- **Reduce-motion helper** — `useReduceMotion` / `motionMs` for celebration fades.

### Changed

- You tab links Downloads, Sources, Privacy; exposes reminders and rukhsah.
- Reader passes `tajweedLabels` into `AyahText`.
- `quran.db` rebuild includes gloss column (19.4 MB).

### Known issues / human gates before submit

- Scholarly review of `docs/REVIEW-PACKET.md` — hard gate.
- Morphology corpus may be GPL — decide: replace with NoorBayan, open-source, or confirm licence.
- Swap Amiri → KFGQPC Uthmanic HAFS when the official zip is obtainable.
- Host privacy policy at a public HTTPS URL (`sanad.app` is not yet owned).
- Device QA on real iOS 16+ / Android 10+ hardware.
- Permissioned default translation (Khattab / Abdel Haleem).

---

## [0.2.0] — 2026-07-27 — meaning, tafsir and reciters

The meaning module, which the previous versions did not have at all. Prompted by a fair
piece of pushback: other Quran apps have solved these problems, and several things I had
deferred turned out to be reachable with open data.

### Added — the Meaning study screen (`app/ayah/[id].tsx`)

Long-press any ayah → **Study this ayah**. One ayah taken apart three ways:

- **Word by word** — an RTL grid of every word with its root beneath it. Tap a word for
  its root, lemma, grammar, and *every other place that root appears in the Qur'an*,
  each one tappable. That cross-reference is the thing a plain reader cannot give you.
- **Grammar** — every word's part of speech and features, in plain English.
- **Tafsir** — classical commentary for that ayah.

### Added — tafsir

- 122 tafsirs across 34 languages from [`spa5k/tafsir_api`](https://github.com/spa5k/tafsir_api).
  English includes Ibn Kathir, Al-Jalalayn, Maarif-ul-Quran, Al-Mukhtasar, Asbab al-Nuzul.
- Catalogue ships in `quran.db` so the picker works offline; text is fetched per surah
  and cached forever. Filesystem access is guarded throughout — a platform without a
  writable filesystem degrades to network-only instead of crashing the tab.

### Added — reciters and audio

- 13 reciters catalogued (`src/features/audio.ts`), chosen for range: murattal, a slow
  *mu'allim* teaching pace for memorisation, mujawwad, and a Warsh riwayah.
- Continuous surah playback that advances ayah by ayah (`useRecitation`), with the
  playing ayah highlighted in the reader. Tap an ayah to play from there.
- Per-surah offline download, sequential rather than parallel — EveryAyah is a free
  community host and 286 parallel requests would be rude and rate-limited.
- Plays with the screen off and in the background, because that is how people listen.

### Fixed — a real grammar bug, found by reading the data instead of a spec

The first version of `describePos` mapped the corpus tag `P` to "preposition". It isn't.
`pos` only ever holds **N, V or P — noun, verb, or *particle***; the fine-grained
category lives in `features` (`NEG`, `DEM`, `PRON`, `ACT_PCPL`). The screen was calling
لَا a preposition when it is a negation.

Rewritten against actual rows from the built database. Now:

```
ذَٰلِكَ        demonstrative     masculine singular · distant ("that") · addressed to you
ٱلْكِتَٰبُ      noun              definite · masculine · nominative (the doer)
لَا            negative particle
فِيهِ          preposition       he / it
لِّلْمُتَّقِينَ  active participle definite · form VIII (reflexive) · masculine plural · genitive
```

Also fixed the redundant "masculine singular · masculine" — a specific code now subsumes
the general one it implies.

### Known gap — word-by-word English gloss

Still missing, and it is the one thing standing between this and a complete WBW
experience. Not for lack of trying: QUL is blocked by the sandbox, corpus.quran.com is
GPL, and the MIT-licensed `NoorBayan/Quranic` keeps its token-level data in a `.rar` with
no extractor available here. Full table of what was tried in `docs/DATA.md`.

The UI and pipeline are already shaped for it — the word grid renders a gloss under each
word the moment a `gloss` column exists on `words`.

---

## [0.1.2] — 2026-07-27 — first visual pass

Rendered the app for the first time (web target + Playwright) rather than only checking
that it bundles. Two real bugs surfaced immediately that no typecheck or bundle check
could have caught.

### Fixed

- **Ayah markers rendered as tofu boxes.** U+06DD (۝ ARABIC END OF AYAH) exists only in
  mushaf faces; system Arabic fonts have no glyph for it. Now gated on the licensed font
  being present, falling back to ornate parentheses ﴿١﴾ which have far wider coverage and
  still read as Qur'anic.
- **Quiz highlight was invisible.** The lesson asks "which rule applies to the highlighted
  letters?" while marking them with `textDecorationLine: 'underline'` — which disappears
  under Arabic descenders and tashkeel, making the question literally unanswerable.
  Replaced with a tinted background band.

### Added

- Web target (`react-dom`, `react-native-web`, `@expo/metro-runtime`) and `wasm` in
  Metro's `assetExts`, so `expo-sqlite` runs on wa-sqlite in a browser. **Not a release
  target** — it exists so agents can render and screenshot the real app instead of
  inferring from a green bundle. Worth keeping for exactly that reason.

### Verified visually

Onboarding, Today, Read, reader (light + dark), Learn, lesson teach + quiz, Review, You.
SQLite reads, tajweed colouring, RTL, localised surah names, the tab bar, and read-tracking
feeding the chain all confirmed working on screen — not just compiling.

### Note for whoever screenshots next

This container has no Arabic font (DejaVu only, no Arabic Extended-A), so headless
Chromium tofus the Uthmani open-tanwīn codepoints (U+08F0–08F2). That is an environment
artefact, not an app bug — inject Noto Naskh Arabic (`@fontsource/noto-naskh-arabic` on
npm, OFL) via `addStyleTag` before capturing, or the screenshots will libel the app.

---

## [0.1.1] — 2026-07-27 — recitation scaffolding

### Added

- **On-device recitation recognition** via [`yazinsai/tilawa`](https://github.com/yazinsai/tilawa)
  — `src/features/recitation/`. MIT SDK over an 88 MB ONNX FastConformer CTC model
  (Cyberistic `c2c-direct-mixed-tta`, NVIDIA base, CC-BY-4.0) that decodes then re-ranks
  against actual Qur'anic text.
- `runner.ts` — ONNX seam. The runtime is *injected*, never imported, because Metro
  resolves statically and recitation is an optional download; importing it would force a
  native module into every build and rule out Expo Go.
- `assets.ts` — optional 88 MB download with `.part` staging so a killed download can
  never look "ready" on next launch. Verse records are built from our own `quran.db`
  rather than downloading a second copy of the Qur'an.
- `index.ts` — session lifecycle, per-mode streaming presets (conservative for graded
  memorisation, aggressive-advance for follow-along), and `summarise()` which reports the
  first unmatched word rather than a score.
- `docs/RECITATION.md` — what it can and cannot do, architecture, licensing, and an
  explicit list of what is unverified.

### Changed

- `docs/RESEARCH.md` §3 rewritten. **Correcting my earlier note**: I had recorded that
  the "yazins" model could not be found and recommended `tarteel-ai/whisper-*-ar-quran`.
  Tilawa supersedes that — it targets verse *identification* rather than open-vocabulary
  transcription, which is the right problem, and it won a 20-approach bake-off that
  included Whisper variants.
- `docs/ROADMAP.md` v2.0 substantially de-risked and made concrete. Tajweed grading stays
  explicitly out of scope.

### Verified

- `@tilawa/core` installed from npm (0.1.0) and our integration typechecked against the
  real `.d.ts`, not the README.
- Confirmed it resolves and bundles under Metro — it is ESM-only with no CJS fallback,
  a genuine RN resolution risk that turned out fine.

### Not verified — needs hardware

Inference has never run. The model is on GitHub Releases (unreachable from this sandbox)
and `onnxruntime-react-native` needs a dev build. The riskiest remaining unknown is
whether `expo-audio` can deliver 16 kHz mono Float32 PCM chunks. Treat this as reviewed
scaffolding, not working code. Upstream's 100% accuracy figure is on 53 samples; build
our own benchmark before any public claim.

---

## [0.1.0] — 2026-07-27 — foundation

First build. Establishes the product, the data pipeline, the app skeleton with several
fully working surfaces, and the Studio.

### Added — product & docs

- Named the product **Sanad**, after the unbroken chain of transmission. Checked
  candidate names against the App Store; `Tibyan` and `Mishkah` were taken. Rationale
  and rejected names in `docs/BRAND.md`.
- `docs/RESEARCH.md` — competitor teardown (Quran.com, Tarteel, QariAI, Muslim Pro,
  Ayat, Quranly, Learn Quran Tajwid), the gap we build into, App Store 4.3 duplicate-
  rejection defences, data source survey, on-device ASR options.
- `docs/DESIGN.md` — design system, Apple HIG compliance table, and an explicit
  gamification ethics section: what we take from Duolingo and what we reject and why.
- `docs/ROADMAP.md` — v1 (P0/P1), v1.1, v1.2 Studio, v2 recitation ASR, v2.1+.
- `docs/DATA.md`, `docs/BRAND.md`, `AGENTS.md` (agent contract), `CLAUDE.md`.

### Added — data pipeline

- `packages/quran-data/scripts/build-db.mjs` builds `quran.db` (17.7 MB) using Node 22's
  built-in `node:sqlite` — no native dependency. Downloads are cached; the build is
  reproducible and offline after first run.
- 6,236 ayat (Uthmani Hafs), 114 surahs, 1,140 localised surah names across 10 languages,
  6,236 translations + transliterations, 77,429 morphology-annotated words, and a
  catalogue of all 492 available translation editions so the download UI works offline.
- **Tajweed is computed, not imported.** `tajweed-engine.mjs` derives 97,792 rule spans
  from the exact text we ship. See "Fixed" below for why.
- Build-time self-checks: ayah/surah counts, surah counts cross-checked against a second
  independent metadata source, all tajweed spans in bounds, and an iqlab count canary.
- `export-studio-data.mjs` emits a compact JSON slice for the web Studio.

### Added — mobile app (Expo SDK 57, RN 0.86, React 19.2)

- Design system: semantic light/dark palettes, 4pt spacing, type scale with Dynamic Type,
  independent Arabic size setting, tajweed rule colours.
- i18n with plurals, named interpolation, per-key English fallback, and RTL awareness.
  10 launch locales; English and Arabic catalogues are substantial, the other eight cover
  core navigation and onboarding.
- Two-database architecture: bundled read-only `quran.db`, separate `sanad-user.db` for
  progress, so content updates can never touch user data.
- **Reader** — surah list with search, ayah reader, tajweed colouring with tappable
  rule explanations, translation/transliteration toggles, reading settings sheet with
  live preview, long-press ayah actions.
- **Word inspector** — tap any word for root, lemma, part of speech, and how many times
  the root occurs in the Qur'an.
- **Today** — daily wird, the chain, review and lesson entry points, one primary action.
- **Learn** — three-unit tajweed curriculum (9 lessons) with original teaching copy, and
  a lesson engine that generates quiz questions from *real ayat* pulled live from the
  tajweed table.
- **Review** — SM-2 spaced repetition with two deliberate departures: a lapse softens the
  interval instead of resetting it, and no score is ever shown.
- **You** — progress, theme, language, reading settings, privacy statement, optional
  donate link.
- **Onboarding** — four steps, skippable, no account.
- Chain badge with rukhsah-aware streak logic (a missed day covered by a concession still
  links the chain).

### Added — Sanad Studio (`apps/studio`)

- Vite + React + Remotion single-page studio. Ayah picker across all 6,236 ayat, layer
  toggles (Arabic / transliteration / translation), simple vs word-by-word highlight,
  four animation presets, six backgrounds, three social formats, Arabic size control.
- Live `@remotion/player` preview; state is encoded in the URL so any configuration is a
  shareable link.
- Always-on watermark — this is the growth loop.
- `scripts/render.mjs` renders MP4 via `@remotion/renderer`.

### Fixed — three real bugs found by checking output against reality

1. **Tajweed dataset misalignment.** Started with `cpfair/quran-tajweed`. Its offsets
   index a 2017 Tanzil snapshot; against nine candidate Uthmani editions the best anchor
   match was **40.55%**, with drift *inside* ayat. Only 921 of 4,771 annotated ayat
   aligned. Rather than colour the wrong letters of the Qur'an, we compute rules against
   our own text. Full write-up in `docs/DATA.md`.
2. **Noon sākinah written bare.** The engine initially required an explicit sukūn, which
   the Uthmani text usually omits (`مِن قَبۡلِكَ`). Ikhfa fired 42 times instead of 6,431.
3. **Open tanwīn and decomposed hamza.** Uthmani uses U+08F0–08F2 for tanwīn and writes
   `أ` as alef + U+0654. Both were being missed, which made izhār appear to fire almost
   everywhere. After fixing, **iqlab lands on exactly 270** — matching its well-known
   occurrence count, and now asserted in the build as a regression canary.

### Known issues / not done

- Mushaf font (KFGQPC Uthmanic HAFS) is licensed and absent; the app falls back to the
  platform Arabic face. One-line enable once the file is dropped in — `src/theme/fonts.ts`.
- Recitation audio not wired up (P0 #16).
- Eight of ten locale catalogues cover core keys only; the rest fall back to English.
  Full translation needs native review, not machine output.
- Studio bundles the full ayah dataset (1.5 MB gzipped); should lazy-load per surah.
- Not yet done: scholarly review of all tajweed content, accessibility audit at largest
  Dynamic Type, licence audit on the morphology corpus, App Store metadata and privacy
  policy. All tracked as v1 P0 in `docs/ROADMAP.md`.
- `confidence: 'review'` tajweed rules (the noon/meem family, longer madds) are computed
  and stored but not coloured by default, pending that review.
