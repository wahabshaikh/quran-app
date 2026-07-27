/**
 * Read-only queries against the bundled content database.
 *
 * All of these are offline by definition — `quran.db` ships inside the binary.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import type {
  AyahFull,
  Edition,
  SurahWithName,
  TajweedSpan,
  Word,
} from './types';

export async function listSurahs(
  db: SQLiteDatabase,
  locale: string
): Promise<SurahWithName[]> {
  return db.getAllAsync<SurahWithName>(
    `SELECT s.*,
            COALESCE(n.name, s.name_translit) AS name,
            n.meaning AS meaning
       FROM surahs s
       LEFT JOIN surah_names n ON n.surah_id = s.id AND n.lang = ?
      ORDER BY s.id`,
    locale
  );
}

export async function getSurah(
  db: SQLiteDatabase,
  id: number,
  locale: string
): Promise<SurahWithName | null> {
  return db.getFirstAsync<SurahWithName>(
    `SELECT s.*,
            COALESCE(n.name, s.name_translit) AS name,
            n.meaning AS meaning
       FROM surahs s
       LEFT JOIN surah_names n ON n.surah_id = s.id AND n.lang = ?
      WHERE s.id = ?`,
    locale,
    id
  );
}

/** All ayat of a surah, with the chosen translation and transliteration joined. */
export async function getSurahAyat(
  db: SQLiteDatabase,
  surah: number,
  edition: string
): Promise<AyahFull[]> {
  const rows = await db.getAllAsync<AyahFull>(
    `SELECT a.*, t.text AS translation, tl.text AS transliteration
       FROM ayahs a
       LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition = ?
       LEFT JOIN transliterations tl ON tl.ayah_id = a.id
      WHERE a.surah = ?
      ORDER BY a.ayah`,
    edition,
    surah
  );
  return fillDownloadedTranslations(rows, edition);
}

export async function getAyatByIds(
  db: SQLiteDatabase,
  ids: number[],
  edition: string
): Promise<AyahFull[]> {
  if (!ids.length) return [];
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<AyahFull>(
    `SELECT a.*, t.text AS translation, tl.text AS transliteration
       FROM ayahs a
       LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition = ?
       LEFT JOIN transliterations tl ON tl.ayah_id = a.id
      WHERE a.id IN (${placeholders})
      ORDER BY a.id`,
    edition,
    ...ids
  );
  return fillDownloadedTranslations(rows, edition);
}

/** Overlay user-DB downloads when the bundled edition has no text. */
async function fillDownloadedTranslations(
  rows: AyahFull[],
  edition: string
): Promise<AyahFull[]> {
  if (!rows.length || rows.every((r) => r.translation)) return rows;
  try {
    const { getUserDb } = await import('./userDb');
    const user = await getUserDb();
    // Ensure the downloads table exists (no-op if already created).
    await user.execAsync(`
      CREATE TABLE IF NOT EXISTS translations (
        edition TEXT NOT NULL,
        ayah_id INTEGER NOT NULL,
        text    TEXT NOT NULL,
        PRIMARY KEY (edition, ayah_id)
      );
    `);
    const ids = rows.map((r) => r.id);
    const placeholders = ids.map(() => '?').join(',');
    const extras = await user.getAllAsync<{ ayah_id: number; text: string }>(
      `SELECT ayah_id, text FROM translations
        WHERE edition = ? AND ayah_id IN (${placeholders})`,
      edition,
      ...ids
    );
    if (!extras.length) return rows;
    const map = new Map(extras.map((e) => [e.ayah_id, e.text]));
    return rows.map((r) =>
      r.translation ? r : { ...r, translation: map.get(r.id) ?? null }
    );
  } catch {
    return rows;
  }
}

/** Tajweed spans for a set of ayat, grouped by ayah id. */
export async function getTajweedFor(
  db: SQLiteDatabase,
  ayahIds: number[]
): Promise<Map<number, TajweedSpan[]>> {
  const out = new Map<number, TajweedSpan[]>();
  if (!ayahIds.length) return out;
  const placeholders = ayahIds.map(() => '?').join(',');
  const rows = await db.getAllAsync<TajweedSpan & { ayah_id: number }>(
    `SELECT ayah_id, rule, start, end, confidence
       FROM tajweed
      WHERE ayah_id IN (${placeholders})
      ORDER BY ayah_id, start`,
    ...ayahIds
  );
  for (const r of rows) {
    if (!out.has(r.ayah_id)) out.set(r.ayah_id, []);
    out.get(r.ayah_id)!.push({ rule: r.rule, start: r.start, end: r.end, confidence: r.confidence });
  }
  return out;
}

export async function getWords(db: SQLiteDatabase, ayahId: number): Promise<Word[]> {
  return db.getAllAsync<Word>(
    'SELECT * FROM words WHERE ayah_id = ? ORDER BY position',
    ayahId
  );
}

/** Other places the same root appears — the payoff of shipping morphology. */
export async function getRootOccurrences(
  db: SQLiteDatabase,
  root: string,
  limit = 20
): Promise<{ ayah_id: number; surah: number; ayah: number; text: string }[]> {
  return db.getAllAsync(
    `SELECT w.ayah_id, a.surah, a.ayah, w.text
       FROM words w JOIN ayahs a ON a.id = w.ayah_id
      WHERE w.root = ?
      ORDER BY w.ayah_id
      LIMIT ?`,
    root,
    limit
  );
}

export async function countRoot(db: SQLiteDatabase, root: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) n FROM words WHERE root = ?',
    root
  );
  return row?.n ?? 0;
}

export async function listEditions(
  db: SQLiteDatabase,
  lang?: string
): Promise<Edition[]> {
  if (lang) {
    return db.getAllAsync<Edition>(
      'SELECT * FROM editions WHERE kind = ? AND lang = ? ORDER BY name',
      'translation',
      lang
    );
  }
  return db.getAllAsync<Edition>(
    'SELECT * FROM editions WHERE bundled = 1 ORDER BY name'
  );
}

/** Full offline catalogue for the Downloads screen. */
export async function listAllEditions(
  db: SQLiteDatabase,
  lang?: string
): Promise<Edition[]> {
  if (lang) {
    return db.getAllAsync<Edition>(
      `SELECT * FROM editions
        WHERE kind = 'translation' AND lang = ?
        ORDER BY bundled DESC, name`,
      lang
    );
  }
  return db.getAllAsync<Edition>(
    `SELECT * FROM editions WHERE kind = 'translation' ORDER BY bundled DESC, name`
  );
}

export async function searchAyat(
  db: SQLiteDatabase,
  query: string,
  edition: string,
  limit = 40
): Promise<AyahFull[]> {
  const like = `%${query}%`;
  return db.getAllAsync<AyahFull>(
    `SELECT a.*, t.text AS translation, tl.text AS transliteration
       FROM ayahs a
       LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition = ?
       LEFT JOIN transliterations tl ON tl.ayah_id = a.id
      WHERE t.text LIKE ? OR a.text LIKE ?
      ORDER BY a.id
      LIMIT ?`,
    edition,
    like,
    like,
    limit
  );
}
