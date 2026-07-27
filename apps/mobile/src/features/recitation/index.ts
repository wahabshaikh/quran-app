/**
 * On-device recitation recognition.
 *
 * Wraps `@tilawa/core` (MIT) running Cyberistic's `c2c-direct-mixed-tta`
 * FastConformer CTC model (CC-BY-4.0, NVIDIA base) entirely on the device.
 *
 * WHAT THIS DOES
 *   Identifies *which* verse is being recited, and how far through it the
 *   reciter is (`word_progress` gives matched word indices). That is enough to
 *   power two high-value features:
 *     1. Memorisation check — did you recite the ayah, in order, without
 *        skipping, and where exactly did you stumble?
 *     2. Follow-along reading — the highlight tracks your voice.
 *
 * WHAT THIS DOES NOT DO
 *   It does not grade pronunciation. It cannot tell you your madd was four
 *   counts instead of two, or that a qalqalah was too heavy. Never present its
 *   output as a tajweed verdict. See docs/RECITATION.md and rule 2 in AGENTS.md.
 *
 * PRIVACY
 *   Audio never leaves the device. There is no network call at inference time.
 *   This is a promise in docs/BRAND.md, not an implementation detail.
 */
import {
  createTilawaSession,
  AGGRESSIVE_ADVANCE_STREAMING_CONFIG,
  CONSERVATIVE_STREAMING_CONFIG,
  type StreamingConfig,
  type TilawaAssets,
  type TilawaSession,
  type WorkerOutbound,
} from '@tilawa/core';
import type { SQLiteDatabase } from 'expo-sqlite';
import { createRecitationRunner } from './runner';
import {
  buildQuranRecords,
  loadRecitationAssets,
  type RecitationAssetPaths,
} from './assets';

export { setOnnxRuntime, isRuntimeAvailable } from './runner';
export {
  RECITATION_MODEL,
  getRecitationAssetState,
  downloadRecitationAssets,
  removeRecitationAssets,
  type RecitationAssetState,
} from './assets';

export type RecitationEvent = WorkerOutbound;

export type RecitationMode = 'memorisation' | 'followAlong';

/**
 * Streaming presets, chosen per use case.
 *
 * - Memorisation is graded, so a false verse match is costly → conservative.
 * - Follow-along just moves a highlight, and lagging behind the reciter feels
 *   broken → advance eagerly.
 */
const CONFIG_FOR: Record<RecitationMode, StreamingConfig> = {
  memorisation: CONSERVATIVE_STREAMING_CONFIG,
  followAlong: AGGRESSIVE_ADVANCE_STREAMING_CONFIG,
};

export type StartRecitationOptions = {
  /** The content database — the verse text comes from ours, not a second copy. */
  db: SQLiteDatabase;
  mode: RecitationMode;
  onEvent: (event: RecitationEvent) => void;
};

/**
 * Opens a recitation session. Throws if the model has not been downloaded or
 * the ONNX runtime has not been registered — both are user-initiated steps, so
 * callers should check `getRecitationAssetState()` first and show the download
 * prompt rather than relying on the throw.
 */
export async function startRecitation({
  db,
  mode,
  onEvent,
}: StartRecitationOptions): Promise<TilawaSession> {
  const quranRecords = await buildQuranRecords(db);
  const paths: RecitationAssetPaths = await loadRecitationAssets(quranRecords);
  const runner = await createRecitationRunner(paths.modelPath);
  const assets: TilawaAssets = paths.assets;

  return createTilawaSession(runner, assets, {
    config: CONFIG_FOR[mode],
    onOutput: onEvent,
  });
}

/**
 * Summarises a stream of events into something a memorisation screen can show.
 *
 * Deliberately reports the *first* word not matched rather than a score. The
 * useful feedback for hifz is "you paused here", not "you got 84%" — and a
 * score on scripture is exactly the framing docs/DESIGN.md rules out.
 */
export type RecitationProgress = {
  surah: number | null;
  ayah: number | null;
  matchedWords: number;
  totalWords: number;
  /** Index of the first word the recogniser has not matched yet, or null. */
  stuckAt: number | null;
  confidence: number;
};

export function summarise(events: RecitationEvent[]): RecitationProgress {
  const progress: RecitationProgress = {
    surah: null,
    ayah: null,
    matchedWords: 0,
    totalWords: 0,
    stuckAt: null,
    confidence: 0,
  };

  for (const e of events) {
    if (e.type === 'verse_match') {
      progress.surah = e.surah;
      progress.ayah = e.ayah;
      progress.confidence = e.confidence;
    }
    if (e.type === 'word_progress') {
      progress.surah = e.surah;
      progress.ayah = e.ayah;
      progress.totalWords = e.total_words;
      progress.matchedWords = e.matched_indices.length;

      const matched = new Set(e.matched_indices);
      progress.stuckAt = null;
      for (let i = 0; i < e.total_words; i++) {
        if (!matched.has(i)) {
          progress.stuckAt = i;
          break;
        }
      }
    }
  }

  return progress;
}
