# Recitation recognition

On-device recognition of *which verse* is being recited, and *how far through it* the
reciter is. Powered by [`@tilawa/core`](https://github.com/yazinsai/tilawa).

**Status: reviewed scaffolding, not working code.** Types check against the real SDK and
the package bundles under Metro, but inference has never run — see "What is unverified".

---

## What it can and cannot do

| | |
|---|---|
| ✅ Identify the verse being recited (`surah:ayah`, with confidence) | |
| ✅ Track word-level position within the verse (`matched_indices`) | |
| ✅ Follow a continuous recitation across verses | |
| ❌ Grade pronunciation | It cannot tell you a madd ran four counts instead of two |
| ❌ Detect tajweed errors | Different problem, still unsolved |

**Never present its output as a tajweed verdict.** That is rule 2 in `AGENTS.md`, and
this is the most likely place to break it. The model knows *what* you recited, not *how
well*. If we ever surface pronunciation hints, they must be framed as "check this with
your teacher", never as a judgement.

## The two features it unlocks

### 1. Memorisation check (v2.0)

Recite an ayah from memory; the app confirms you got it, in order, without skipping, and
shows exactly which word you stumbled on. `summarise()` in `index.ts` deliberately
reports `stuckAt` — the first unmatched word index — rather than a percentage. The useful
feedback for hifz is "you paused here", not "you scored 84%", and a score on scripture is
exactly the framing `docs/DESIGN.md` §3 rules out.

### 2. Follow-along reading (v2.0)

The reader's highlight tracks your voice as you recite. `AyahText` already supports a
`dimmed` prop and per-span rendering, so the plumbing largely exists.

Different use cases want different streaming behaviour, so the mode picks a preset:

| Mode | Preset | Why |
|---|---|---|
| `memorisation` | `CONSERVATIVE_STREAMING_CONFIG` | Graded, so a false verse match is costly |
| `followAlong` | `AGGRESSIVE_ADVANCE_STREAMING_CONFIG` | A lagging highlight feels broken |

---

## Architecture

```
   your screen
        │  setOnnxRuntime(ort)        ← once, after opt-in
        │  startRecitation({db, mode, onEvent})
        ▼
  features/recitation/
    index.ts    session lifecycle, mode presets, summarise()
    runner.ts   SessionRunner over onnxruntime — the injected seam
    assets.ts   the 88 MB optional download, and verse records from quran.db
        │
        ▼
   @tilawa/core  →  CTC decode + re-rank against Qur'anic text
```

### Why the ONNX runtime is injected, not imported

Metro resolves imports **statically**. If `runner.ts` imported
`onnxruntime-react-native` directly, every build would need the native ONNX module
present — even though recitation is an optional ~88 MB download most users will never
enable, and adding a native module means no Expo Go.

So `runner.ts` types the runtime structurally and never imports the package. The screen
that owns the feature calls `setOnnxRuntime(ort)` once, after the user has opted in.
This mirrors Tilawa's own design (it keeps the same seam for the same reason) and keeps
the base app free of the dependency.

### Why verse records come from our own database

Tilawa's `quran` asset is typed `unknown[]` and its adapter reads surah/ayah/text fields.
We already ship all 6,236 verses in `quran.db`, so `buildQuranRecords(db)` supplies that
shape from our own database rather than downloading a second copy of the Qur'an. One
source of truth for the text — and one less thing that can silently diverge.

Only the model, `vocab.json` and `quran_ctc_tokens.json` are downloaded.

### Download integrity

Each file downloads to a `.part` path and is only moved into place once complete. A
download killed mid-flight can therefore never look "ready" on the next launch, which
would otherwise surface as a corrupt-model crash rather than a resumable download. 88 MB
over a poor connection is exactly the case that needs this, and this feature will be most
wanted where connectivity is worst.

---

## Privacy

Audio never leaves the device. There is no network call at inference time. This is a
promise in `docs/BRAND.md`, not an implementation detail — and it must be stated plainly
on the screen that asks for microphone permission, because "an app that listens to you
recite" is exactly the thing users are right to be suspicious of.

---

## Licensing

| Component | Licence | Obligation |
|---|---|---|
| `@tilawa/core` | MIT | attribution |
| `c2c-direct-mixed-tta` model | CC-BY-4.0 (NVIDIA base) | **attribution required** |

Both are commercially usable. The CC-BY attribution must appear in the app's
Sources & Licences screen before this ships.

---

## To make it work

1. `npm install onnxruntime-react-native` (native module → requires a dev build, not
   Expo Go; add the config plugin).
2. Create a dev build: `npx expo prebuild && npx expo run:ios`.
3. Wire microphone capture at **16 kHz mono Float32**, ~300 ms chunks, into
   `session.feed()`. `expo-audio` is already a dependency; confirm it can deliver raw PCM
   at that rate, and fall back to a native recorder if not.
4. Call `setOnnxRuntime(ort)` at feature entry.
5. Build a real benchmark before claiming any accuracy — see below.

## What is unverified

- **Inference has never run.** The 88 MB model lives on GitHub Releases, unreachable from
  the build sandbox, and ORT needs a native build. Types check; behaviour is untested.
- **Audio pipeline.** Whether `expo-audio` can deliver 16 kHz mono Float32 PCM chunks is
  unconfirmed. This is the most likely thing to need replacing.
- **npm lags the repo.** `@tilawa/core` is 0.1.0 on npm; the README documents v0.2.0
  release assets. Check the asset URLs still match the installed SDK version.
- **Accuracy in the wild.** 100% on a 53-sample benchmark is a promising signal, not a
  guarantee. Background noise, children's voices, non-Arab accents, recitation speed and
  different qirā'āt are all untested. Build our own benchmark before any App Store claim.
