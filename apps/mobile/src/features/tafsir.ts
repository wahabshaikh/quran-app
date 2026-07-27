/**
 * Tafsir — classical commentary on each ayah.
 *
 * Source: spa5k/tafsir_api — 122 tafsirs across 34 languages, served as static
 * per-surah JSON from GitHub. Includes Ibn Kathir, Al-Jalalayn, Maarif-ul-Quran,
 * Al-Mukhtasar, Asbab al-Nuzul and Tanwir al-Miqbas in English alone.
 *
 * Why not bundled: a single tafsir is roughly 20 MB across 114 files, and there
 * are 122 of them. Bundling even one would nearly triple the app. Instead the
 * *catalogue* ships inside quran.db (so the picker works with the radio off),
 * and a surah's text is fetched once and then cached forever.
 *
 * Offline behaviour: anything you have read before stays readable offline. The
 * core promise — Arabic, translation, tajweed, review — never depended on this.
 */
import { Directory, File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';

const BASE = 'https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir';

export type TafsirEdition = {
  slug: string;
  name: string;
  author: string | null;
  lang: string;
  source: string | null;
};

/** One ayah's commentary. */
export type TafsirEntry = {
  ayah: number;
  text: string;
};

/**
 * Filesystem access is best-effort.
 *
 * Caching is an optimisation, not a requirement — if the platform can't give us
 * a filesystem (the web target doesn't implement `File`/`Directory`), tafsir
 * must still load over the network rather than taking the whole tab down with
 * it. Every filesystem call here goes through these guards.
 */
function safely<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

const dir = () => new Directory(Paths.document, 'tafsir');
const fileFor = (slug: string, surah: number) => new File(dir(), `${slug}-${surah}.json`);
const cacheAvailable = () => safely(() => Boolean(dir()), false);

export async function listTafsirs(
  db: SQLiteDatabase,
  lang?: string
): Promise<TafsirEdition[]> {
  if (lang) {
    return db.getAllAsync<TafsirEdition>(
      'SELECT * FROM tafsirs WHERE lang = ? ORDER BY name',
      lang
    );
  }
  return db.getAllAsync<TafsirEdition>('SELECT * FROM tafsirs ORDER BY lang, name');
}

/** Languages that actually have a tafsir, for the picker. */
export async function listTafsirLanguages(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ lang: string }>(
    'SELECT DISTINCT lang FROM tafsirs ORDER BY lang'
  );
  return rows.map((r) => r.lang);
}

export function isSurahCached(slug: string, surah: number): boolean {
  return safely(() => fileFor(slug, surah).exists, false);
}

/**
 * Strips the HTML that some tafsirs carry, since we render into plain <Text>.
 * Deliberately conservative — it only removes tags and decodes the handful of
 * entities that actually appear, rather than trying to be a general parser.
 */
function toPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Loads one surah's tafsir, from cache when present, otherwise over the network
 * (and then cached). Returns a map of ayah number to commentary.
 */
export async function getTafsirForSurah(
  slug: string,
  surah: number
): Promise<Map<number, string>> {
  let raw: string | null = safely(() => {
    const f = fileFor(slug, surah);
    return f.exists ? f.textSync() : null;
  }, null);

  if (raw === null) {
    const res = await fetch(`${BASE}/${slug}/${surah}.json`);
    if (!res.ok) throw new Error(`Tafsir unavailable (${res.status})`);
    raw = await res.text();

    // Cache for next time. Failure here is not an error the reader should see —
    // they got their tafsir; it just won't be available offline.
    safely(() => {
      const d = dir();
      if (!d.exists) d.create({ intermediates: true });
      // Written only after the full body has been read, so a dropped
      // connection cannot leave a truncated file that then looks cached.
      const f = fileFor(slug, surah);
      f.create();
      f.write(raw as string);
      return true;
    }, false);
  }

  const parsed = JSON.parse(raw) as { ayahs?: { ayah: number; text: string }[] };
  const out = new Map<number, string>();
  for (const a of parsed.ayahs ?? []) {
    out.set(a.ayah, toPlainText(a.text ?? ''));
  }
  return out;
}

export function cachedSurahCount(slug: string): number {
  return safely(() => {
    const d = dir();
    if (!d.exists) return 0;
    return d.list().filter((f) => f.name.startsWith(`${slug}-`) && f.name.endsWith('.json'))
      .length;
  }, 0);
}

export function removeTafsir(slug: string): void {
  safely(() => {
    const d = dir();
    if (!d.exists) return false;
    for (const entry of d.list()) {
      if (entry.name.startsWith(`${slug}-`)) entry.delete();
    }
    return true;
  }, false);
}

/** Whether downloads will persist on this platform. */
export function canCacheOffline(): boolean {
  return cacheAvailable();
}
