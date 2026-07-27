# Sanad · سَنَد

**The chain reaches you.**

A Qur'an app for reading every day, learning the tajweed, understanding the meaning, and
memorising — built so that a nine-year-old and a seventy-year-old can both use it.

Free forever. No ads. No accounts. No tracking. Works fully offline.

> A *sanad* is the unbroken chain of teachers through which the Qur'an reached us.
> This app honours that chain — it does not replace it. For an ijāzah, and to have your
> recitation corrected properly, find a qualified teacher.

---

## What's here

```
apps/mobile/          Expo app — the product
apps/studio/          Remotion web studio — share ayah videos (the growth surface)
packages/quran-data/  build pipeline that produces the offline database
docs/                 research, design, data, roadmap, changelog
AGENTS.md             the contract for anyone (human or agent) working on this
```

## Quick start

```bash
# 1. Build the offline database (~17.7 MB, cached after first run)
node packages/quran-data/scripts/build-db.mjs

# 2. Run the app
cd apps/mobile && npm install && npx expo start

# 3. Run the studio
cd apps/studio && npm install && npm run dev
```

Requires Node 22 (the pipeline uses the built-in `node:sqlite`).

## The idea

Every Qur'an app is *one* of these: a reader, a memoriser, a tajweed drill, or a habit
tracker. None of them join those into a single daily loop where reading an ayah teaches
you to pronounce it, understand its grammar, and remember it.

Sanad is that loop. It takes Duolingo's clarity — short sessions, an obvious next action,
immediate feedback, spaced repetition — and rejects its psychology. No hearts gating
scripture, no leaderboards ranking people by Qur'an, no guilt notifications. Missing a
day is a human thing; the app's response is to make coming back easy.

See `docs/DESIGN.md` for where those lines are drawn and why.

## Status

**v0.1.0 — foundation.** The data pipeline, design system, offline database, reader,
word inspector, tajweed curriculum, spaced repetition, and the Studio all work. What
still stands between this and the App Store is tracked as v1 P0 in `docs/ROADMAP.md` —
most importantly the licensed mushaf font, recitation audio, and scholarly review of all
tajweed content.

Read `docs/TODO.md` for every open issue and how to fix it, and `docs/CHANGELOG.md`
for what was built and what was learned building it.

## Support

Sanad is free forever, with no ads and no paid tier. If it helps you, you can
[buy me a coffee](https://buymeacoffee.com/wahabshaikh) — entirely optional.

## Attribution

Qur'anic text, translations and transliterations come from the King Fahd Complex and
Tanzil via [`fawazahmed0/quran-api`](https://github.com/fawazahmed0/quran-api);
morphology from [`mustafa0x/quran-morphology`](https://github.com/mustafa0x/quran-morphology);
surah metadata from [`quran-json`](https://www.npmjs.com/package/quran-json). Full detail
and outstanding licensing work in `docs/DATA.md`.
