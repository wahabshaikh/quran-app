# Sanad — open issues and how to fix them

A handoff document. Everything known to be missing, broken, or unverified, with enough
detail to act on without re-deriving context.

**Read `AGENTS.md` first.** It has ten non-negotiable rules. Several tasks below will
tempt you to break rule 1 (never gate the Qur'an) or rule 2 (never ship unverified
religious content). Don't.

Verify after every task:

```bash
cd apps/mobile && npx tsc --noEmit
cd apps/mobile && npx expo export --platform ios --output-dir /tmp/x
cd apps/studio && npm run build
node packages/quran-data/scripts/build-db.mjs   # if you touched the pipeline
```

Then append to `docs/CHANGELOG.md`.

**Seeing the app.** A web target exists purely so you can render and screenshot real
screens instead of trusting a green bundle — that is how two visual bugs were caught.
See §D3 for the recipe. Use it.

---


## Status — 2026-07-28 App Store MVP pass

Agent-completable UI scope cut and launch bugs fixed (see `docs/CHANGELOG.md` 0.3.1).
Remaining hard gates are human:

| Gate | Status |
|---|---|
| P0-1 Scholarly review | Packet ready at `docs/REVIEW-PACKET.md` — **awaiting sign-off** |
| P0-2 WBW gloss | **Done** (NoorBayan MIT, 77429/77429) |
| P0-3 Licence audit | Font + gloss resolved; **morphology GPL + translation permission still human** |
| P0-4 Mushaf font | KFG licence OK; **Amiri Quran interim** until official zip obtainable |
| P0-5 App identity assets | **Done** |
| P0-6 Legal / store metadata | In-app + `docs/PRIVACY.md` + `docs/APP_STORE.md`; **need public HTTPS URL** |
| P0-7 Accessibility | Labels + reduce-motion helper done; **device VoiceOver / Dynamic Type pass still needed** |
| P0-8 Device QA | **Not run on real hardware** (SDK 57 vs App Store Expo Go mismatch) |
| P1 Downloads / Reminders / Rukhsah / Share image | **Done** (tafsir removed from Downloads for v1) |
| Half-baked UI cut | **Done** — tafsir, Make video, Learn u2–3, v2 sources |

---

## Priority 0 — blocks App Store submission

### P0-1 · Scholarly review of all religious content — HARD GATE

Nothing else matters if this isn't done. **Do not ship without it.**

Needs a qualified reviewer (ideally with ijāzah) to check:

- `apps/mobile/src/features/curriculum.ts` — all 9 lesson bodies and takeaways
- `apps/mobile/src/i18n/locales/en.json` — every `tajweed.*.desc` string
- `apps/mobile/src/features/grammar.ts` — the plain-English grammar glosses
- `packages/quran-data/scripts/tajweed-engine.mjs` — the rules marked `'review'`

**Agent's job:** you cannot do this review. What you *can* do is prepare it — export
every reviewable string into a single annotated document with its source file and line,
so a human reviewer can work through it in one pass. Put it at `docs/REVIEW-PACKET.md`.

Currently the five `certain` rules are coloured by default and the `review` ones are
computed but hidden. That gate lives in `DEFAULT_VISIBLE_RULES` in
`apps/mobile/src/theme/tokens.ts`. **Do not widen it** until sign-off.

### P0-2 · Word-by-word English gloss — the biggest functional gap

The Meaning screen renders each word with root, lemma and grammar, but no English gloss
under the Arabic. Everything is shaped for it; only the data is missing.

Four sources, tried and documented in `docs/DATA.md`:

| Source | Status |
|---|---|
| [QUL](https://qul.tarteel.ai/resources/translation) | **Best option.** Has WBW in many languages. Was unreachable from the previous build sandbox — should work for you. |
| [`NoorBayan/Quranic`](https://github.com/NoorBayan/Quranic) | **MIT licensed**, `corpus/Quranic.rar` has a `trans` column per token. Needs `unrar`/`7z`. |
| `corpus.quran.com` v0.4 | Has it, but **GPL** — see P0-3. |
| `fawazahmed0/quran-api` | 492 editions, none word-by-word. Ruled out. |

**Fix:**

1. Add a `gloss TEXT` column to the `words` table in the schema inside
   `packages/quran-data/scripts/build-db.mjs`.
2. In the morphology step, join the gloss by `surah:ayah:word` position key.
3. Add a build assertion: at least 70,000 of 77,429 words should have a gloss. Fail the
   build below that rather than shipping a half-populated column.
4. Surface it in `apps/mobile/app/ayah/[id].tsx` → `WordsTab`. There is already a
   `<Text variant="caption">` under each word showing the root; add the gloss above it
   and move the root to the smaller line.
5. Same in the Studio's word-by-word style (`apps/studio/src/remotion/AyahVideo.tsx`)
   so shared videos can show gloss.

If the gloss is large, ship it as a downloadable pack rather than in the base DB —
follow the pattern in `apps/mobile/src/features/tafsir.ts`.

### P0-3 · Licence audit — needs a human decision, then code

Three separate problems. **Get answers before public release.**

1. **Morphology corpus (GPL risk).** `mustafa0x/quran-morphology` derives from the
   Quranic Arabic Corpus, which is GPL. GPL in an App Store binary is a genuine legal
   problem. Options: confirm the specific licence, replace with the MIT
   `NoorBayan/Quranic` data, or open-source the app. **This one is load-bearing** — the
   entire Meaning module depends on it.
2. **Default translation.** Currently Yusuf Ali (1934) as a public-domain placeholder,
   set in `BUNDLED_TRANSLATIONS` in `build-db.mjs`. Get written permission for Dr.
   Mustafa Khattab (Clear Quran) or Abdel Haleem and swap it.
3. **Mushaf font.** See P0-4.

Record outcomes in `docs/DATA.md` under "Outstanding licensing work".

### P0-4 · Mushaf font

The Arabic renders in the platform's default Arabic face, not the mushaf shape people
know. Most visible quality gap in the app.

**Fix** (a genuinely one-line change once you have the file):

1. Obtain KFGQPC Uthmanic Script HAFS and confirm redistribution terms.
2. Drop `UthmanicHafs.ttf` into `apps/mobile/assets/fonts/`.
3. In `apps/mobile/src/theme/fonts.ts`: uncomment the `FONT_MAP` entry and set
   `ARABIC_FONT = 'UthmanicHafs'`.

Nothing else changes — every Qur'anic text site spreads `arabicFontStyle`.

**Side effect to verify:** `ayahMarker()` in `src/components/AyahText.tsx` switches from
the ﴿١﴾ fallback to the proper ۝ glyph automatically. Screenshot the reader and confirm
it is not a tofu box (see §D3).

### P0-5 · App identity assets

Still Expo defaults. `apps/mobile/assets/` needs: `icon.png` (1024×1024), adaptive icon
layers, `splash-icon.png`, `favicon.png`.

Design brief is in `docs/BRAND.md`: an illuminated ayah marker rendered as an
interlocking chain link, gold on deep ink. Must be legible at 60px and distinct in a
folder full of green mosque icons.

### P0-6 · Legal and store metadata

- Privacy policy. Easy to write honestly: no account, no analytics, no telemetry,
  nothing leaves the device. Audio/tafsir downloads are the only network calls.
- A **Sources & Licences** screen. `you.sources` is already a translation key with no
  screen behind it. Must credit: Tanzil / King Fahd Complex, `fawazahmed0/quran-api`,
  `mustafa0x/quran-morphology`, `quran-json`, `spa5k/tafsir_api`, EveryAyah, and — if
  recitation ships — CC-BY-4.0 for the NVIDIA base model (**attribution is required by
  that licence, not optional**).
- App Store description, keywords, screenshots.

### P0-7 · Accessibility audit

Never done. Release checklist item, not a nice-to-have.

- Every screen at the **largest** Dynamic Type size. Layouts use flex and wrapping, so
  this should mostly hold — but verify, especially `app/(tabs)/index.tsx` cards and the
  lesson quiz option buttons.
- VoiceOver pass. Arabic should read in an Arabic voice via `accessibilityLanguage="ar"`
  (already set in `AyahText`) — confirm it actually switches.
- `AccessibilityInfo.isReduceMotionEnabled` is **not currently checked anywhere**.
  `docs/DESIGN.md` promises reduced motion degrades celebration animation to a fade.
  Implement it.
- Tajweed colourblind mode — `tajweedLabels` exists in settings and is wired to a toggle
  in the You screen, but **nothing reads it**. Implement: show a rule abbreviation above
  each coloured span in `AyahText`.

### P0-8 · Device QA

iOS 16+ and Android 10+, small phones, tablets. Nothing has ever run on a real device.

---

## Priority 1 — features with settings but no UI

Each of these has working logic and a persisted setting, and **no way for a user to
reach it**. These are the highest value-per-hour tasks in the file.

### P1-1 · Downloads screen

`you.downloads` is a translation key with no screen. Build `app/downloads.tsx` with three
sections, and link it from `app/(tabs)/you.tsx`.

**Translations** — `listEditions(db, lang)` in `src/db/queries.ts` already returns all
492 editions from the bundled catalogue. Downloading one means fetching
`https://raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/{id}.json` and
inserting into the user DB (add a `translations` table to `src/db/userDb.ts` — do **not**
write to the read-only `quran.db`).

**Reciters** — everything is written and unused in `src/features/audio.ts`:
`listReciters`, `downloadSurah`, `isSurahDownloaded`, `removeSurahAudio`,
`reciterDiskUsage`. Wire a picker that sets `reciterId`, plus per-surah download with
progress and a disk-usage readout.

**Tafsirs** — same story in `src/features/tafsir.ts`: `listTafsirs`,
`listTafsirLanguages`, `cachedSurahCount`, `removeTafsir`, `canCacheOffline`. Wire a
picker that sets `tafsirEdition`.

### P1-2 · Reminders

`reminderHour` persists; nothing schedules anything. `expo-notifications` is installed.

Implement in `src/features/reminders.ts`: a single daily local notification at the
user's chosen hour, cancellable in one tap.

**Read `docs/DESIGN.md` §3 before writing the copy.** Max one per day. Neutral wording.
No guilt, no loss-aversion, no "your streak is about to die". If a day was missed the
app says "welcome back" and offers a short return session.

### P1-3 · Rukhsah

Designed in `docs/DESIGN.md`, referenced by the chain logic in `src/db/userDb.ts`
(`getChain` already honours a `rukhsah` column), and **never granted**. The column exists
and is always 0.

Implement: 2 per month, applied automatically to a missed day. Also a manual pause (for
travel, illness, menstruation) that suspends the chain without breaking it — **the app
must never ask why**. Surface the `today.rukhsah.applied` string, which already exists.

### P1-4 · Share ayah as an image

`docs/ROADMAP.md` lists this as v1 P0 #14 and it is **not implemented** — the share
action in `src/components/AyahActionsSheet.tsx` shares plain text only.

`react-native-view-shot` and `expo-sharing` are already installed. Render an offscreen
card (Arabic + translation + reference + watermark, styled like the Studio's `parchment`
background), capture, share.

### P1-5 · Complete the localisation

English and Arabic are substantial. The other eight (ur, id, tr, fr, bn, ms, ha, es)
cover ~44 core keys and fall back to English for the rest.

**Do not machine-translate this.** It is religious content and the app's credibility
depends on it reading naturally. Get native speakers. Prioritise Urdu, Indonesian and
Turkish by population.

Also verify RTL layout properly in Arabic and Urdu — `docs/DESIGN.md` §6 requires it and
it has never been checked on a device.

---

## Priority 2 — reading experience gaps

### P2-1 · Search

No search at all. Add SQLite **FTS5** virtual tables over `ayahs.text` and
`translations.text` in `build-db.mjs`, then a search screen. `searchAyat()` in
`src/db/queries.ts` currently does a naive `LIKE` — replace it.

Arabic search must be diacritic-insensitive: normalise by stripping the marks in
`DIACRITICS` (see `tajweed-engine.mjs` for the exact set) into a separate indexed column.

### P2-2 · Bookmarks, notes, highlights

The `bookmarks` table already exists in `src/db/userDb.ts` and nothing uses it. Add
actions to `AyahActionsSheet` and a list in the You tab.

### P2-3 · Juz and page navigation

`read.juz` is a translation key with no UI. `ayahs.juz` is populated. Add a Juz tab to
the Read screen.

True mushaf **page** layout is a bigger job and needs page-boundary data (QUL has mushaf
layouts) — treat separately.

### P2-4 · Tap-to-play is a surprising default

In `app/surah/[id].tsx` a plain tap on an ayah starts audio. That is easy to trigger by
accident while scrolling. Consider moving playback to an explicit per-ayah button and
leaving tap for selection.

### P2-5 · Word-by-word audio and karaoke highlighting

Needs per-word audio timestamps, which QUL has. Once present, `AyahText` already supports
per-span rendering — highlight the current word during playback.

---

## Priority 3 — recitation (v2)

Scaffolding is committed at `apps/mobile/src/features/recitation/` and typechecks
against the real SDK, but **inference has never run**. Read `docs/RECITATION.md` fully
before touching it.

### P3-1 · Make it actually run

1. `npm install onnxruntime-react-native` — native module, so no Expo Go. Add the config
   plugin and create a dev build: `npx expo prebuild && npx expo run:ios`.
2. Download the 88 MB model from
   [tilawa releases](https://github.com/yazinsai/tilawa/releases/tag/v0.2.0). The app
   downloads it at runtime (`src/features/recitation/assets.ts`), so just verify the URLs
   still resolve — **npm's `@tilawa/core` is 0.1.0 while the README documents v0.2.0
   assets, so check they match**.
3. Call `setOnnxRuntime(ort)` at feature entry.
4. **The riskiest unknown:** whether `expo-audio` can deliver **16 kHz mono Float32 PCM**
   in ~300 ms chunks into `session.feed()`. If it can't, you need a native recorder.
   Establish this first — it determines whether the whole feature is viable.

### P3-2 · Build a real accuracy benchmark

Upstream reports 100% on a **53-sample** benchmark. That is a promising signal, not a
guarantee. Before any public accuracy claim, test against background noise, children's
voices, non-Arab accents, varied recitation speed, and different qirā'āt.

### P3-3 · Boundaries — do not cross

The model identifies **which verse** was recited and how far through it you are. It does
**not** grade pronunciation. Never present its output as tajweed feedback. Memorisation
checking and follow-along highlighting are in scope; tajweed grading is not.

---

## Priority 4 — Studio

### P4-1 · MP4 export from the browser

`apps/studio/scripts/render.mjs` renders via `@remotion/renderer` in Node. The browser UI
only shows the command. Wire **Remotion Lambda** behind an Export button — composition ids
(`ayah-story`, `ayah-square`, `ayah-landscape`) are unchanged.

### P4-2 · Lazy-load the ayah dataset

The whole Qur'an is bundled into the JS chunk — 5 MB raw, 1.5 MB gzipped. Split
`apps/studio/src/data/ayat.json` per surah and fetch on demand.

### P4-3 · Deploy and wire the deep link

The mobile app links to `BRAND.studioUrl` (`https://sanad.app/studio`) from the ayah
sheet. That domain doesn't exist yet. Deploy the static build, then verify the deep link
round-trips with `?s=&a=` pre-filling.

### P4-4 · Word-by-word timing

Highlight advances on a fixed ~26 frames per word. Once audio timestamps exist (P2-5),
drive it from real recitation timing.

### P4-5 · Recitation audio on the video

No audio track. Add the selected reciter's ayah audio via Remotion's `<Audio>`.

---

## Appendix

### D1 · Environment gotchas that will waste your time

- **`npx expo install` needs `api.expo.dev`.** If unreachable, resolve versions from
  `node_modules/expo/bundledNativeModules.json` and use plain `npm install`.
- **Some installs need `--legacy-peer-deps`** — there is a `react-dom` peer conflict in
  the Expo tree.
- **`metro.config.js` must keep `db` and `wasm` in `assetExts`** or the bundled database
  silently vanishes from the build.
- **Never `require()` a font file that isn't present.** Metro resolves requires
  statically and the whole bundle fails. That is why `FONT_MAP` is empty and gated.
- The pipeline uses Node 22's built-in `node:sqlite` — no native dependency, but it does
  require Node 22.

### D2 · Things already investigated — don't redo them

- **Remotion cannot run in React Native.** Officially not planned. The Studio is a web
  app, which is better for sharing anyway. `docs/RESEARCH.md` §4.
- **`cpfair/quran-tajweed` offsets don't align** with any Uthmani edition available.
  Measured: best of nine editions was 40.55%, with drift *inside* ayat. We compute
  tajweed instead. `docs/DATA.md`.
- **Three Uthmani encoding traps** already handled in `tajweed-engine.mjs`: noon sākinah
  is written bare, tanwīn uses U+08F0–08F2, hamza is decomposed. If you touch that file,
  the **iqlab canary must stay at ~270** — the build asserts it.
- **The corpus `pos` field is only N/V/P** (noun/verb/**particle**). The fine category
  lives in `features`. Mapping `P` to "preposition" mislabels لَا as a preposition — this
  bug has been fixed once already in `src/features/grammar.ts`; don't reintroduce it.

### D3 · How to see the app (do this — it catches real bugs)

```bash
cd apps/mobile
npx expo export --platform web --output-dir /tmp/web
# serve /tmp/web with an SPA fallback (any unknown path → index.html), then
# drive it with Playwright at an iPhone viewport
```

**Two traps:**

1. A plain static server 404s on `/read`, `/surah/1` etc. You need the SPA fallback.
2. **A container with no Arabic font will render the Uthmani text as tofu boxes** and
   make you think the app is broken. It isn't. Inject a real Arabic face before
   capturing — `@fontsource/noto-naskh-arabic` (OFL) via `page.addStyleTag`.

Both visual bugs found so far (tofu ayah markers, an invisible quiz highlight) were
invisible to `tsc` and to a successful bundle. Look at the screens.

### D4 · Decisions that need a human, not an agent

Do not guess at these:

1. **GPL or not?** The morphology corpus may be GPL. Accepting it likely means
   open-sourcing the app. Refusing it means replacing the data. Everything in the Meaning
   module depends on the answer.
2. **Which translation to bundle**, and getting written permission.
3. **Who reviews the religious content**, and when.
4. Whether the product name stays **Sanad** — it is a one-line change in
   `apps/mobile/src/brand/brand.ts` and nothing else hardcodes it.
