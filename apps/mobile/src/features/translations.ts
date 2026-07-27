/**
 * Downloadable translations.
 *
 * Catalogue lives in the read-only quran.db; the text of non-bundled editions
 * is fetched from fawazahmed0/quran-api and stored in the user DB so an app
 * update never wipes a user's downloads.
 */
import { getUserDb } from '../db/userDb';

const QURAN_API = 'https://raw.githubusercontent.com/fawazahmed0/quran-api/1';

let schemaReady = false;

async function ensureSchema() {
  if (schemaReady) return;
  const db = await getUserDb();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS translations (
      edition TEXT NOT NULL,
      ayah_id INTEGER NOT NULL,
      text    TEXT NOT NULL,
      PRIMARY KEY (edition, ayah_id)
    );
    CREATE TABLE IF NOT EXISTS translation_meta (
      edition TEXT PRIMARY KEY,
      installed_at TEXT NOT NULL
    );
  `);
  schemaReady = true;
}

export async function listInstalledTranslations(): Promise<string[]> {
  await ensureSchema();
  const db = await getUserDb();
  const rows = await db.getAllAsync<{ edition: string }>(
    'SELECT edition FROM translation_meta ORDER BY edition'
  );
  return rows.map((r) => r.edition);
}

export function isTranslationInstalled(edition: string): boolean {
  // Sync-friendly check used by list UIs; falls back to false until async refresh.
  return false;
}

export async function hasTranslation(edition: string): Promise<boolean> {
  await ensureSchema();
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ edition: string }>(
    'SELECT edition FROM translation_meta WHERE edition = ?',
    edition
  );
  return Boolean(row);
}

export async function downloadTranslation(edition: string): Promise<void> {
  await ensureSchema();
  const res = await fetch(`${QURAN_API}/editions/${edition}.json`);
  if (!res.ok) throw new Error(`Translation unavailable (${res.status})`);
  const data = (await res.json()) as { quran: { text: string }[] };
  if (!Array.isArray(data.quran) || data.quran.length < 6000) {
    throw new Error('Translation payload looked incomplete');
  }

  const db = await getUserDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM translations WHERE edition = ?', edition);
    for (let i = 0; i < data.quran.length; i++) {
      await db.runAsync(
        'INSERT INTO translations (edition, ayah_id, text) VALUES (?,?,?)',
        edition,
        i + 1,
        data.quran[i].text
      );
    }
    await db.runAsync(
      'INSERT OR REPLACE INTO translation_meta (edition, installed_at) VALUES (?,?)',
      edition,
      new Date().toISOString()
    );
  });
}

export async function removeTranslation(edition: string): Promise<void> {
  await ensureSchema();
  const db = await getUserDb();
  await db.runAsync('DELETE FROM translations WHERE edition = ?', edition);
  await db.runAsync('DELETE FROM translation_meta WHERE edition = ?', edition);
}

/** Look up one ayah from a downloaded (non-bundled) edition. */
export async function getDownloadedTranslation(
  edition: string,
  ayahId: number
): Promise<string | null> {
  await ensureSchema();
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ text: string }>(
    'SELECT text FROM translations WHERE edition = ? AND ayah_id = ?',
    edition,
    ayahId
  );
  return row?.text ?? null;
}
