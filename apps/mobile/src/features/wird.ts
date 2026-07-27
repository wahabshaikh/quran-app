/**
 * The daily wird — the portion the user committed to reading today.
 *
 * Design intent (docs/DESIGN.md §3): the wird is a *commitment*, not a quota.
 * Nothing is ever locked behind it, missing it costs nothing, and changing it
 * has no penalty. It exists to make "what do I do now?" have one obvious answer.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { getKV, setKV, getTodayActivity } from '../db/userDb';
import type { WirdSize } from '../store/settings';

const CURSOR_KEY = 'wird.cursor'; // canonical ayah id the user is up to

export type Wird = {
  /** Ayah ids in today's portion. */
  ayahIds: number[];
  /** How many of them are already read today. */
  done: number;
  total: number;
  startAyahId: number;
  surah: number;
  fromAyah: number;
  toAyah: number;
  complete: boolean;
};

export async function getWirdCursor(): Promise<number> {
  const raw = await getKV(CURSOR_KEY);
  const n = raw ? Number(raw) : 1;
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export async function setWirdCursor(ayahId: number): Promise<void> {
  await setKV(CURSOR_KEY, String(Math.max(1, Math.min(6236, ayahId))));
}

/**
 * Today's portion starts wherever the user left off and runs for `size` ayat,
 * clipped to the end of the mushaf.
 */
export async function getTodayWird(db: SQLiteDatabase, size: WirdSize): Promise<Wird> {
  const start = await getWirdCursor();
  const ids: number[] = [];
  for (let i = 0; i < size && start + i <= 6236; i++) ids.push(start + i);

  const rows = await db.getAllAsync<{ id: number; surah: number; ayah: number }>(
    `SELECT id, surah, ayah FROM ayahs WHERE id IN (${ids.map(() => '?').join(',')}) ORDER BY id`,
    ...ids
  );

  const activity = await getTodayActivity();
  const done = Math.min(activity.ayat_read, ids.length);

  return {
    ayahIds: ids,
    done,
    total: ids.length,
    startAyahId: start,
    surah: rows[0]?.surah ?? 1,
    fromAyah: rows[0]?.ayah ?? 1,
    toAyah: rows[rows.length - 1]?.ayah ?? 1,
    complete: done >= ids.length,
  };
}

/** Advance the cursor past the portion just completed. */
export async function completeWird(w: Wird): Promise<void> {
  const next = Math.min(6236, w.startAyahId + w.total);
  await setWirdCursor(next);
}
