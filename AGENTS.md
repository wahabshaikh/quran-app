# Working on Sanad

This project is built almost entirely by AI agents. This file is the contract. Read it
before touching anything; keep it true when you change things.

## What this is

**Sanad** — a Qur'an app for reading daily, learning tajweed, understanding the meaning,
and memorising. Free forever, no ads, no accounts, works fully offline. Inspired by
Duolingo's *clarity*, explicitly not its *psychology*. See `docs/BRAND.md`.

## Read these first

| File | Why |
|---|---|
| `docs/ROADMAP.md` | What is in v1 and what is deliberately not. **Check before building anything.** |
| `docs/DESIGN.md` | Design system, Apple HIG rules, and the gamification boundaries |
| `docs/DATA.md` | The two databases, the sources, and why tajweed is computed |
| `docs/RESEARCH.md` | Market, data sources, ASR, and constraints already investigated |
| `docs/BRAND.md` | Name, voice, palette, what we never do |
| `docs/TODO.md` | **Every open issue, with how to fix it.** Start here if you are picking up work. |
| `docs/CHANGELOG.md` | Append to this every time you ship something |

## Layout

```
apps/mobile/          Expo app (SDK 57, expo-router, TypeScript)
  app/                routes — file-based
  src/
    brand/            brand constants; the ONLY place the product name lives
    theme/            tokens, ThemeProvider, fonts
    i18n/             catalogues + translate()
    db/               queries (content) + userDb (progress)
    features/         wird, srs, curriculum, lessonEngine, lessonProgress
                      recitation/ (v2 scaffolding — see docs/RECITATION.md)
    components/       AyahText, sheets, ui primitives
  assets/db/quran.db  bundled content database (built, not committed by hand)

apps/studio/          Remotion web studio — the share/marketing surface
packages/quran-data/  the build pipeline that produces quran.db
docs/                 everything above
```

## Rules that are not negotiable

These exist because breaking them either disrespects the text or breaks a promise made
to users.

1. **Never gate the Qur'an.** No lives, hearts, paywalls, streak-locks, or "come back
   tomorrow" on reading. Learning features may be paced; scripture never is.
2. **Never ship unverified religious content.** Tajweed and grammar explanations need a
   qualified reviewer. `confidence: 'review'` data stays out of the default UI.
3. **Never shame the user.** No guilt notifications, no loss-aversion, no error haptics
   on a wrong answer, no leaderboards ranking people by Qur'an.
4. **Never break offline.** Core reading, learning and review work with the radio off.
   Anything needing the network is an optional download.
5. **Never send data off device.** No analytics, no accounts, no telemetry in v1.
6. **Qur'anic Arabic renders only through `<AyahText>`.** It is always RTL, always the
   mushaf font, always 2× line height. Never style it with a generic text component.
7. **No user-facing string literals in components.** Everything goes through `t()`.
8. **Semantic tokens only** — `c.accent`, never `'#0E6E5C'`.
9. **44×44pt minimum** touch targets; every interactive element needs an
   `accessibilityLabel`.
10. **The product name lives in `src/brand/brand.ts`.** Nothing else hardcodes it.

## Before you commit

```bash
cd apps/mobile && npx tsc --noEmit          # must be clean
cd apps/mobile && npx expo export --platform ios --output-dir /tmp/x   # must bundle
cd apps/studio && npm run build             # must build
node packages/quran-data/scripts/build-db.mjs   # if you touched the pipeline
```

The DB build has self-checks — 6236 ayat, 114 surahs, every tajweed span in bounds, and
the iqlab canary at ~270. If it throws, do not work around it; the data is wrong.

Then append to `docs/CHANGELOG.md`.

## Definition of done for any feature

- [ ] Works fully offline
- [ ] Localised; RTL verified in Arabic or Urdu
- [ ] Usable at the largest Dynamic Type size; VoiceOver labelled
- [ ] Light and dark
- [ ] Religious content reviewed, sources attributed
- [ ] `docs/CHANGELOG.md` updated

## Environment notes

- Expo **SDK 57**, RN 0.86, React 19.2, Node 22.
- `npx expo install` needs `api.expo.dev`. If it is unreachable, resolve versions from
  `node_modules/expo/bundledNativeModules.json` and use plain `npm install`.
- Some peer deps need `--legacy-peer-deps` (a `react-dom` conflict in the Expo tree).
- `node:sqlite` (built into Node 22) is used by the pipeline — no native dependency.

## Things already investigated — don't redo them

- **Remotion cannot run in React Native.** Officially not planned. The Studio is a web
  app, which is better for sharing anyway. `docs/RESEARCH.md` §4.
- **`cpfair/quran-tajweed` offsets don't align** with any Uthmani edition we can get.
  Measured: best of nine editions was 40.55%. We compute tajweed instead. `docs/DATA.md`.
- **On-device recitation ASR is solved by `yazinsai/tilawa`** — MIT SDK, 88 MB ONNX
  model, native RN support, word-level streaming alignment. Scaffolding is committed at
  `src/features/recitation/`. It identifies *which* verse is recited, NOT how well —
  never present it as tajweed feedback. `docs/RECITATION.md`.
