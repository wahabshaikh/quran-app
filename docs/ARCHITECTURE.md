# Architecture

## Shape

```
┌──────────────────────────────────────────────────────────┐
│  apps/mobile — Expo SDK 57, expo-router, TypeScript      │
│                                                          │
│   app/            routes (file-based)                    │
│     (tabs)/       Today · Read · Learn · Review · You    │
│     surah/[id]    the reader                             │
│     lesson/[id]   the lesson player                      │
│     onboarding                                           │
│                                                          │
│   src/features/   wird · srs · curriculum · lessonEngine │
│   src/db/         queries (content) · userDb (progress)  │
│   src/components/ AyahText · sheets · ui primitives      │
│   src/theme/      tokens · ThemeProvider · fonts         │
│   src/i18n/       catalogues + translate()               │
│                                                          │
│   ┌────────────────┐        ┌──────────────────┐         │
│   │ quran.db       │        │ sanad-user.db    │         │
│   │ bundled asset  │        │ documents dir    │         │
│   │ read-only      │        │ read-write       │         │
│   └────────────────┘        └──────────────────┘         │
└──────────────────────────────────────────────────────────┘
        ▲                                    ▲
        │ built by                           │ exported for
┌───────┴──────────────┐          ┌──────────┴──────────────┐
│ packages/quran-data  │─────────▶│ apps/studio             │
│ build-db.mjs         │          │ Vite + Remotion         │
│ tajweed-engine.mjs   │          │ share videos            │
└──────────────────────┘          └─────────────────────────┘
```

## Decisions worth knowing

### Two databases, never one

`quran.db` is bundled, read-only, and replaced wholesale on app update.
`sanad-user.db` is created at runtime and holds all progress. They never share a file,
so shipping new content can never endanger a user's memorisation history. Worth the
small extra plumbing.

### The content DB is generated, and its generation is checked

`build-db.mjs` is the only way `quran.db` comes into existence, and it fails loudly
rather than emitting suspect data: ayah and surah counts, a cross-check between two
independent metadata sources, tajweed span bounds, and the iqlab canary (see `DATA.md`).
Never hand-edit the database.

### Tajweed is computed against the shipped text

Pre-computed datasets index into a specific text encoding, and offsets drift against any
other. Computing from our own text makes drift structurally impossible. `DATA.md` has
the measurements that forced this.

### The Studio is a web app, not part of the mobile app

Remotion cannot run in React Native — officially not planned, because re-rendering every
frame can't hit acceptable performance off the web. This turned out to be the better
architecture anyway: a shareable link with zero install friction is a far better growth
surface than an in-app exporter, and server-side rendering beats a phone encoder.

The mobile app gets a lightweight share path (text/still) and deep-links to the Studio
with `?s=<surah>&a=<ayah>` for full video.

### State

- **Settings** — Zustand + AsyncStorage (`src/store/settings.ts`). Persisted, synchronous
  to read, no provider needed.
- **Content** — queried per screen from SQLite. No global cache; SQLite is fast enough
  locally and a cache would just be a second source of truth.
- **Progress** — written straight to `sanad-user.db`; screens refresh on focus, because
  stale progress on the home screen is the fastest way to feel broken.

### i18n is hand-rolled

~60 lines (`src/i18n/index.ts`) supporting ICU plurals, named interpolation, per-key
English fallback and RTL. A full i18n library would add weight to an app whose entire
promise is being light and offline. The per-key fallback matters: a missing translation
degrades to readable English rather than a raw key.

### Rendering Qur'anic Arabic

All of it goes through `<AyahText>` — the single place allowed to render scripture. It
guarantees RTL, the mushaf font, 2× line height, `accessibilityLanguage="ar"` so VoiceOver
picks an Arabic voice, and tappable tajweed spans. It also has a `neutral` highlight mode
so quizzes can point at letters without colour-coding the answer.

Arabic size is a user setting *independent* of system Dynamic Type, and `AyahText` sets
`allowFontScaling={false}` so the two never double-apply. Readers want large Arabic with
normal-sized UI.

### Lessons are generated from the mushaf

`lessonEngine.ts` pulls real ayat containing the rule being taught, straight from the
`tajweed` table, preferring short ones. Nobody practises on invented examples, and the
question bank grows with the data instead of going stale.

### Spaced repetition

SM-2 with two departures (`features/srs.ts`): a lapse multiplies the interval down rather
than resetting to zero, and no score is ever displayed. Sending someone back to day one
on an ayah they have recited a hundred times is demoralising, and for scripture that
matters more than algorithmic purity.
