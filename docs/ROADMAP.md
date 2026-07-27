# Roadmap

The governing constraint: **v1 must be shippable to the App Store and genuinely useful
on its own.** Everything else is an update. A half-built v2 feature in the v1 binary is
worse than no feature.

Status legend: ✅ done · 🟡 in progress · ⬜ not started

---

## v1.0 — "Read and understand" · **the App Store submission**

The thesis for v1: *a beautiful offline mushaf that teaches you what you're reading, with
a daily habit around it.* No AI, no account, no server.

### P0 — blocks submission

| # | Item | Status |
|---|---|---|
| 1 | Expo + expo-router + TypeScript foundation | ✅ |
| 2 | Design system: tokens, theming, light/dark, Dynamic Type | ✅ |
| 3 | i18n framework, RTL, 10 launch languages scaffolded | ✅ |
| 4 | Bundled SQLite DB (Uthmani text, translation, transliteration, tajweed, morphology, metadata) | ✅ |
| 5 | Data pipeline that builds the DB reproducibly from open sources | ✅ |
| 6 | Repository/query layer over `expo-sqlite` | ✅ |
| 7 | **Reader**: surah list, ayah reader, tajweed colouring, translation, transliteration toggles | ✅ |
| 8 | **Word inspector**: tap a word → root, lemma, part of speech, tajweed rules present | ✅ |
| 9 | **Today**: daily wird, chain, progress, single primary action | ✅ |
| 10 | **Learn**: tajweed curriculum shell + first unit, lesson player, quiz types | ✅ |
| 11 | **Review**: SM-2 spaced repetition over ayat, mastery levels | ✅ |
| 12 | **You**: settings, theme, language, Arabic size, reminders, about, donate link | ✅ |
| 13 | Onboarding under 45 s, no account | ✅ |
| 14 | Share an ayah as an image, watermarked, from the reader | ✅ |
| 15 | Mushaf font (KFGQPC Uthmanic HAFS) bundled | ⬜ *licence + asset drop* |
| 16 | Recitation audio: stream + download per surah | ⬜ |
| 17 | Legal: privacy policy, licences/attribution screen, App Store metadata | ⬜ |
| 18 | Accessibility audit at largest Dynamic Type, VoiceOver pass, reduced motion | ⬜ |
| 19 | **Scholarly review of all tajweed/grammar content** — hard gate, cannot ship without | ⬜ |
| 20 | Device QA: iOS 16+/Android 10+, small phones, tablets | ⬜ |

### P1 — ship if ready, cut without regret

- ⬜ Bookmarks, notes, highlights
- ⬜ Search (Arabic + translation, offline FTS5)
- ⬜ Juz/page navigation modes and true mushaf page layout
- ⬜ Home-screen widget: ayah of the day
- ⬜ Additional downloadable translations (the pipeline already supports all 492 editions)

### Explicitly NOT in v1

Microphone, ASR, accounts, sync, social, tafsir, video export on device, community.
Each is a v2+ line item with its own risk.

---

## v1.1 — "Word by word" · ~3 weeks after launch

The first update, aimed at depth for people already using it daily.

- ⬜ **Word-by-word gloss** from QUL, as a downloadable language pack
- ⬜ **Audio timestamps** → karaoke-style word highlighting during recitation
- ⬜ Word-by-word audio
- ⬜ Reciter library (download per reciter)
- ⬜ Tajweed curriculum units 2–6 (complete makhārij + all noon/meem rules)
- ⬜ Search with FTS5 if it slipped from v1

---

## v1.2 — "The Studio" · the growth push

The Share Studio ships as a **web app** (`apps/studio`) — Remotion cannot run in React
Native (see `RESEARCH.md` §4). This is an advantage: a shareable link with zero install
friction is a better growth surface than an in-app exporter.

- 🟡 Single-page Remotion studio: ayah picker, layer toggles (Arabic / transliteration /
  translation), styles (simple / word-by-word highlight), animation presets, backgrounds
- 🟡 Live `@remotion/player` preview
- ⬜ Server-side render → MP4 (Remotion Lambda) + WebM/GIF/PNG export
- ⬜ Vertical / square / landscape presets for Reels, TikTok, Stories, YouTube
- ⬜ Watermark (always on, tasteful) + share links back to the app
- ⬜ Deep link: reader → "Make a video" → Studio, pre-filled with the ayah
- ⬜ Open Graph previews so shared links render the ayah in the timeline

---

## v2.0 — "Recite" · the big one

The feature that makes the app irreplaceable, and the one most likely to be done badly.

- ⬜ On-device ASR via `whisper-tiny/base-ar-quran` (ONNX/GGML → `whisper.rn`),
  shipped as an optional ~40–75 MB download
- ⬜ **Memorisation check**: recite from memory, app verifies words and order, and
  prompts you at the exact word you stumbled on. High confidence, high value.
- ⬜ Follow-along reading: highlight follows your voice
- ⬜ **Tajweed feedback — carefully.** Only rules we can detect with high confidence
  (madd length, ghunnah presence, obvious qalqalah). Everything shown as *"check this
  with your teacher"*, never as a verdict. Getting this wrong on scripture is worse
  than not shipping it.
- ⬜ All audio processed on-device. Nothing uploaded, ever. Stated prominently.

---

## v2.1+ — depth and community

- ⬜ Tafsir (Ibn Kathir, Saʿdi, Jalalayn) as downloadable packs
- ⬜ Grammar curriculum: iʿrāb, verb forms, sarf tables built on the morphology data
- ⬜ **Halaqah** — small private circles. Presence and encouragement, never ranking.
- ⬜ Teacher mode: assign wird, review students' progress
- ⬜ Kids mode: larger targets, simpler language, Juz Amma first, parental settings
- ⬜ Optional encrypted backup/sync (still no account required to use the app)
- ⬜ Multiple qirāʾāt (Warsh, Qalun — the data sources already carry them)
- ⬜ iPad/tablet layouts, Apple Watch chain complication, Android widgets

---

## Sequencing rationale

1. **Reading before teaching.** If the mushaf isn't excellent, nothing built on it
   matters. v1 is mostly the reader.
2. **Habit before depth.** The Today loop is what brings people back; without it, depth
   goes unused.
3. **Growth after quality.** The Studio is the marketing engine — but pointing traffic at
   a mediocre app wastes the traffic. Ship it once the app is worth arriving at.
4. **AI last.** It carries the highest technical risk *and* the highest risk of being
   wrong about scripture. It needs a solid base and a review process to sit on.

## Definition of done — every feature

- [ ] Works fully offline
- [ ] Localised, RTL verified
- [ ] Accessible at largest Dynamic Type, VoiceOver labelled
- [ ] Light and dark
- [ ] Religious content reviewed by a qualified reviewer
- [ ] Sources attributed
- [ ] `CHANGELOG.md` updated
