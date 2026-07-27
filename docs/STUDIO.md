# Sanad Studio

`apps/studio` — a single-page web app for turning any ayah into a shareable video.

This is the marketing strategy, not a side feature. The reasoning: a link that renders a
beautiful ayah video in someone's timeline, with a small watermark, costs the viewer
nothing and installs nothing. That is a far better top of funnel for a free app than
paid acquisition.

## Why it's a web app and not part of the mobile app

Remotion cannot run in React Native — the Remotion team states support is **not planned**,
because re-rendering on every frame can't reach acceptable performance outside the web.

Rather than a compromise, this is the better architecture:

- **Zero install friction.** The share surface should be reachable from any link.
- **Real render quality.** `@remotion/renderer` in Node (or Lambda) beats a phone encoder.
- **One codebase** that works from a laptop or a phone browser.

The mobile app deep-links into it — long-press an ayah → *Make a video* → opens
`sanad.app/studio?s=<surah>&a=<ayah>` pre-filled.

## What it does

| Control | Options |
|---|---|
| Ayah | any of the 6,236, by surah + ayah |
| Layers | Arabic · transliteration · translation, independently toggled |
| Arabic style | **simple** (whole ayah) or **word by word** (each word lights in turn, right to left) |
| Animation | rise · fade · reveal · still |
| Background | parchment · ink · emerald · night · gold leaf · plain |
| Format | Story/Reel 1080×1920 · Square 1080×1080 · YouTube 1920×1080 |
| Arabic size | 40–130px |

The **word-by-word** style is the one built to travel: it makes a viewer follow the
Arabic rather than skim past it, which is both better for engagement and better for the
actual purpose.

Backgrounds are deliberately abstract — gradients, paper, ink. No mosque photographs or
sunsets: they are the visual cliché of the category and risk looking unserious next to
revelation.

## The watermark

Always on, bottom-centre, low contrast. It is the growth loop and is not removable —
that is the deal in exchange for a genuinely free tool.

## Shareable state

Every control writes to the URL (`?s=36&a=1&bg=night&st=wbw&an=rise&f=story`), so any
configuration is a link someone else can open and tweak. This is the cheapest possible
virality mechanic and costs nothing to maintain.

## Running it

```bash
cd apps/studio
npm install
npm run dev      # preview at localhost:5173
npm run build    # static output in dist/
```

Data comes from `src/data/*.json`, generated from the same `quran.db` the app ships:

```bash
node packages/quran-data/scripts/export-studio-data.mjs
```

## Rendering video

Preview happens in the browser via `@remotion/player`; **export runs in Node**, because
that is where Remotion renders.

```bash
npm run render -- --surah=36 --ayah=1 --background=night --format=story
```

For production, point `scripts/render.mjs` at **Remotion Lambda** instead of the local
renderer so exports scale without a server. The composition ids (`ayah-story`,
`ayah-square`, `ayah-landscape`) stay the same.

## Known gaps

- The full ayah dataset is bundled into the JS chunk (1.5 MB gzipped). It should lazy-load
  per surah.
- No in-browser MP4 export yet — the render command is the path. Wiring Lambda behind a
  button is the v1.2 task in `ROADMAP.md`.
- Word-by-word timing is fixed at ~26 frames per word. Once QUL audio timestamps are in,
  the highlight should follow real recitation instead.
- No recitation audio track on the video yet.
