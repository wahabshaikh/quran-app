/**
 * Recitation model assets — an OPTIONAL download.
 *
 * The base app must stay light and fully functional offline without any of
 * this. Reading, tajweed, meaning and review never touch these files; only the
 * recitation features do, and only after the user explicitly opts in.
 *
 * Sizes:
 *   fastconformer_full_mixed.onnx   ~88 MB   (int4 MatMul + int8 Conv/LayerNorm)
 *   vocab.json                      small
 *   quran_ctc_tokens.json           small
 *
 * `quran.json` is NOT downloaded — we already ship all 6,236 verses in
 * quran.db, so Tilawa's verse records are built from our own database. One
 * source of truth for the text.
 *
 * Uses the SDK 54+ `File`/`Directory`/`Paths` API. The old
 * `FileSystem.documentDirectory` string API is deprecated and throws at runtime.
 */
import { Directory, File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { TilawaAssets, CtcTokenTable } from '@tilawa/core';

const RELEASE = 'https://github.com/yazinsai/tilawa/releases/download/v0.2.0';

export const RECITATION_MODEL = {
  version: 'v0.2.0',
  /** Cyberistic c2c-direct-mixed-tta, base nvidia/stt_ar_fastconformer_hybrid_large_pcd_v1.0 */
  name: 'c2c-direct-mixed-tta',
  approximateBytes: 88 * 1024 * 1024,
  licence: 'CC-BY-4.0 (NVIDIA base model) · SDK MIT',
  files: {
    model: {
      name: 'fastconformer_full_mixed.onnx',
      url: `${RELEASE}/fastconformer_full_mixed.onnx`,
    },
    vocab: { name: 'vocab.json', url: `${RELEASE}/vocab.json` },
    ctcTokens: { name: 'quran_ctc_tokens.json', url: `${RELEASE}/quran_ctc_tokens.json` },
  },
} as const;

type AssetKey = keyof typeof RECITATION_MODEL.files;
const ASSET_KEYS = Object.keys(RECITATION_MODEL.files) as AssetKey[];

const dir = () => new Directory(Paths.document, 'recitation');
const fileFor = (key: AssetKey) => new File(dir(), RECITATION_MODEL.files[key].name);

export type RecitationAssetState =
  | { status: 'absent' }
  | { status: 'partial' }
  | { status: 'ready'; bytes: number };

export function getRecitationAssetState(): RecitationAssetState {
  const files = ASSET_KEYS.map(fileFor);
  const present = files.filter((f) => f.exists);

  if (present.length === 0) return { status: 'absent' };
  if (present.length < files.length) return { status: 'partial' };

  return { status: 'ready', bytes: present.reduce((n, f) => n + (f.size ?? 0), 0) };
}

export type AssetDownloadProgress = {
  file: string;
  /** 0–1 for the current file. */
  fraction: number;
  fileIndex: number;
  fileCount: number;
};

/**
 * Downloads the model and its token tables.
 *
 * Each file lands on a `.part` path and is only moved into place once complete,
 * so a download killed mid-flight can never look "ready" on the next launch —
 * which would otherwise surface as a corrupt-model crash rather than a resume.
 * 88 MB over a poor connection is exactly the case that needs this, and this
 * feature will be most wanted where connectivity is worst.
 */
export async function downloadRecitationAssets(
  onProgress?: (p: AssetDownloadProgress) => void
): Promise<void> {
  const directory = dir();
  if (!directory.exists) directory.create({ intermediates: true });

  for (let i = 0; i < ASSET_KEYS.length; i++) {
    const key = ASSET_KEYS[i];
    const { name, url } = RECITATION_MODEL.files[key];
    const target = fileFor(key);
    if (target.exists) continue;

    const partial = new File(directory, `${name}.part`);
    if (partial.exists) partial.delete();

    const task = File.createDownloadTask(url, partial, {
      onProgress: ({ bytesWritten, totalBytes }) => {
        onProgress?.({
          file: name,
          fraction: totalBytes > 0 ? bytesWritten / totalBytes : 0,
          fileIndex: i,
          fileCount: ASSET_KEYS.length,
        });
      },
    });

    const downloaded = await task.downloadAsync();
    if (!downloaded) throw new Error(`Download failed: ${name}`);
    await downloaded.move(target);
  }
}

export function removeRecitationAssets(): void {
  const directory = dir();
  if (directory.exists) directory.delete();
}

export type RecitationAssetPaths = {
  modelPath: string;
  assets: TilawaAssets;
};

/**
 * Builds Tilawa's verse records from our own quran.db.
 *
 * Tilawa types its `quran` asset as `unknown[]` and its adapter reads
 * surah/ayah/text fields, so we supply that shape from the database we already
 * ship rather than downloading a second copy of the Qur'an.
 */
export async function buildQuranRecords(db: SQLiteDatabase): Promise<unknown[]> {
  return db.getAllAsync(
    `SELECT a.surah, a.ayah, a.text AS text_uthmani, s.name_translit AS surah_name
       FROM ayahs a JOIN surahs s ON s.id = a.surah
      ORDER BY a.id`
  );
}

/** Loads the downloaded JSON assets into memory, ready for `createTilawaSession`. */
export async function loadRecitationAssets(
  quranRecords: unknown[]
): Promise<RecitationAssetPaths> {
  if (getRecitationAssetState().status !== 'ready') {
    throw new Error('Recitation model is not downloaded.');
  }

  const [vocab, quranCtcTokens] = await Promise.all([
    fileFor('vocab').json() as Promise<Record<string, string>>,
    fileFor('ctcTokens').json() as Promise<CtcTokenTable>,
  ]);

  return {
    // React Native cannot hand ORT an ArrayBuffer — it needs a real file path.
    modelPath: fileFor('model').uri,
    assets: { vocab, quranCtcTokens, quran: quranRecords },
  };
}
