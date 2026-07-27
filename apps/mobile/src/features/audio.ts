/**
 * Recitation audio.
 *
 * Source: EveryAyah.com, whose URL scheme is `{base}/{surah:03}{ayah:03}.mp3`
 * and has been stable for years — it is what most Quran apps use.
 *
 * Nothing is bundled. A surah is downloaded on demand and then plays offline
 * forever; before that it streams. The reciter *catalogue* ships in quran.db so
 * the picker works with the radio off.
 */
import { Directory, File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';

export type Reciter = {
  id: string;
  name: string;
  style: string | null;
  bitrate: string | null;
  url: string;
};

const pad3 = (n: number) => String(n).padStart(3, '0');

/** EveryAyah filename for one ayah. */
export const ayahFileName = (surah: number, ayah: number) => `${pad3(surah)}${pad3(ayah)}.mp3`;

export function remoteAyahUrl(reciter: Reciter, surah: number, ayah: number): string {
  return `${reciter.url}/${ayahFileName(surah, ayah)}`;
}

const dir = (reciterId: string) => new Directory(Paths.document, 'audio', reciterId);
const localFile = (reciterId: string, surah: number, ayah: number) =>
  new File(dir(reciterId), ayahFileName(surah, ayah));

export async function listReciters(db: SQLiteDatabase): Promise<Reciter[]> {
  return db.getAllAsync<Reciter>('SELECT * FROM reciters ORDER BY name, style');
}

export async function getReciter(db: SQLiteDatabase, id: string): Promise<Reciter | null> {
  return db.getFirstAsync<Reciter>('SELECT * FROM reciters WHERE id = ?', id);
}

/**
 * Where to play an ayah from: the downloaded file if we have it, otherwise the
 * network. Callers just hand the result to the player and don't care which.
 */
export function sourceForAyah(reciter: Reciter, surah: number, ayah: number): string {
  const local = localFile(reciter.id, surah, ayah);
  return local.exists ? local.uri : remoteAyahUrl(reciter, surah, ayah);
}

export function isSurahDownloaded(reciterId: string, surah: number, ayahCount: number): boolean {
  const d = dir(reciterId);
  if (!d.exists) return false;
  // Cheap check: trust the count rather than stat-ing every ayah.
  const prefix = pad3(surah);
  return d.list().filter((f) => f.name.startsWith(prefix)).length >= ayahCount;
}

export type AudioDownloadProgress = {
  surah: number;
  done: number;
  total: number;
};

/**
 * Downloads a whole surah for offline listening.
 *
 * Sequential rather than parallel on purpose: EveryAyah is a free community
 * host, and hammering it with 286 parallel requests for Al-Baqarah would be
 * both rude and more likely to get rate-limited.
 */
export async function downloadSurah(
  reciter: Reciter,
  surah: number,
  ayahCount: number,
  onProgress?: (p: AudioDownloadProgress) => void,
  signal?: { cancelled: boolean }
): Promise<void> {
  const d = dir(reciter.id);
  if (!d.exists) d.create({ intermediates: true });

  for (let ayah = 1; ayah <= ayahCount; ayah++) {
    if (signal?.cancelled) return;

    const target = localFile(reciter.id, surah, ayah);
    if (!target.exists) {
      const partial = new File(d, `${ayahFileName(surah, ayah)}.part`);
      if (partial.exists) partial.delete();
      try {
        const downloaded = await File.downloadFileAsync(
          remoteAyahUrl(reciter, surah, ayah),
          partial
        );
        await downloaded.move(target);
      } catch {
        // One missing ayah must not abort the whole surah — it will simply
        // stream when played. Reciters occasionally have gaps upstream.
      }
    }
    onProgress?.({ surah, done: ayah, total: ayahCount });
  }
}

export function removeSurahAudio(reciterId: string, surah: number): void {
  const d = dir(reciterId);
  if (!d.exists) return;
  const prefix = pad3(surah);
  for (const entry of d.list()) {
    if (entry.name.startsWith(prefix)) entry.delete();
  }
}

export function removeReciter(reciterId: string): void {
  const d = dir(reciterId);
  if (d.exists) d.delete();
}

/** Total bytes this reciter is using on device. */
export function reciterDiskUsage(reciterId: string): number {
  const d = dir(reciterId);
  if (!d.exists) return 0;
  return d.list().reduce((n, f) => n + ((f as { size?: number }).size ?? 0), 0);
}
