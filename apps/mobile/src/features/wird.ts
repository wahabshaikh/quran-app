/**
 * The daily wird — the portion the user committed to reading today.
 *
 * Design intent (docs/DESIGN.md §3): the wird is a *commitment*, not a quota.
 * Nothing is ever locked behind it, missing it costs nothing, and changing it
 * has no penalty. It exists to make "what do I do now?" have one obvious answer.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { getKV, setKV, today } from '../db/userDb';
import type { WirdSize } from '../store/settings';

const CURSOR_KEY = 'wird.cursor'; // canonical ayah id the user is up to
const doneKey = () => `wird.done.${today()}`;

export type Wird = {
  /** Ayah ids in today's portion. */
  ayahIds: number[];
  /** How many of them are already read today. */
  done: number;
  total: number;
  startAyahId: number;
  /** Surah of the first ayah in the portion. */
  surah: number;
  fromAyah: number;
  /** Surah of the last ayah (may differ when the portion crosses a boundary). */
  endSurah: number;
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

async function getDoneIds(): Promise<Set<number>> {
  const raw = await getKV(doneKey());
  if (!raw) return new Set();
  try {
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((n): n is number => typeof n === 'number'));
  } catch {
    return new Set();
  }
}

async function setDoneIds(ids: Set<number>): Promise<void> {
  await setKV(doneKey(), JSON.stringify([...ids]));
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

  const doneIds = await getDoneIds();
  const done = ids.filter((id) => doneIds.has(id)).length;
  const last = rows[rows.length - 1];

  return {
    ayahIds: ids,
    done,
    total: ids.length,
    startAyahId: start,
    surah: rows[0]?.surah ?? 1,
    fromAyah: rows[0]?.ayah ?? 1,
    endSurah: last?.surah ?? rows[0]?.surah ?? 1,
    toAyah: last?.ayah ?? 1,
    complete: ids.length > 0 && done >= ids.length,
  };
}

/**
 * Count an ayah toward today's wird if it belongs to the portion.
 * The global cursor advances only when the whole portion is done — never from
 * skimming outside it.
 */
export async function markWirdAyahRead(
  db: SQLiteDatabase,
  ayahId: number,
  size: WirdSize
): Promise<void> {
  const w = await getTodayWird(db, size);
  if (!w.ayahIds.includes(ayahId)) return;

  const doneIds = await getDoneIds();
  if (doneIds.has(ayahId)) return;
  doneIds.add(ayahId);
  await setDoneIds(doneIds);

  // Must check membership of *this* portion — doneIds accumulates across
  // portions completed earlier the same day.
  if (w.ayahIds.every((id) => doneIds.has(id))) {
    await completeWird(w);
  }
}

/** Advance the cursor past the portion just completed. */
export async function completeWird(w: Wird): Promise<void> {
  const next = Math.min(6236, w.startAyahId + w.total);
  await setWirdCursor(next);
}
