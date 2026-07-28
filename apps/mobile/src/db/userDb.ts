/**
 * User progress database.
 *
 * Deliberately separate from the bundled `quran.db`. Shipping a new content
 * database in an app update must never risk a user's memorisation history, and
 * a read-only content DB can be replaced wholesale without a migration dance.
 */
import * as SQLite from 'expo-sqlite';

const USER_DB = 'sanad-user.db';
const SCHEMA_VERSION = 1;

let handle: SQLite.SQLiteDatabase | null = null;

export async function getUserDb(): Promise<SQLite.SQLiteDatabase> {
  if (handle) return handle;
  handle = await SQLite.openDatabaseAsync(USER_DB);
  await migrate(handle);
  return handle;
}

async function migrate(db: SQLite.SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= SCHEMA_VERSION) return;

  if (current === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      -- One row per ayah the user has engaged with.
      CREATE TABLE ayah_progress (
        ayah_id    INTEGER PRIMARY KEY,
        mastery    INTEGER NOT NULL DEFAULT 0,
        read_count INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      -- Spaced repetition state (SM-2) for ayat being memorised.
      CREATE TABLE review_cards (
        ayah_id          INTEGER PRIMARY KEY,
        mastery          INTEGER NOT NULL DEFAULT 1,
        ease             REAL    NOT NULL DEFAULT 2.5,
        interval_days    REAL    NOT NULL DEFAULT 0,
        reps             INTEGER NOT NULL DEFAULT 0,
        due_at           TEXT    NOT NULL,
        last_reviewed_at TEXT
      );
      CREATE INDEX idx_cards_due ON review_cards(due_at);

      -- One row per day the user practised. Drives the chain.
      CREATE TABLE daily_activity (
        day        TEXT PRIMARY KEY,   -- local YYYY-MM-DD
        ayat_read  INTEGER NOT NULL DEFAULT 0,
        reviews    INTEGER NOT NULL DEFAULT 0,
        lessons    INTEGER NOT NULL DEFAULT 0,
        wird_met   INTEGER NOT NULL DEFAULT 0,
        rukhsah    INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE lesson_progress (
        lesson_id  TEXT PRIMARY KEY,
        completed_at TEXT NOT NULL,
        score      REAL NOT NULL
      );

      CREATE TABLE bookmarks (
        ayah_id   INTEGER PRIMARY KEY,
        note      TEXT,
        created_at TEXT NOT NULL
      );

      -- Last reading position, so "Continue" always works.
      CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/** Local calendar day, not UTC — a streak must follow the user's midnight. */
export function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const ms = Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad);
  return Math.round(ms / 86_400_000);
}

export async function getKV(key: string): Promise<string | null> {
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setKV(key: string, value: string): Promise<void> {
  const db = await getUserDb();
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
}

// ---------------------------------------------------------------------------
// activity + the chain
// ---------------------------------------------------------------------------

export async function recordAyahRead(ayahId: number): Promise<void> {
  const db = await getUserDb();
  const now = new Date().toISOString();
  const day = today();

  // Unique ayat read today — scrolling past the same ayah must not inflate the
  // chain counter or wird-adjacent totals.
  const seenKey = `read.${day}`;
  const raw = await getKV(seenKey);
  let seen: number[] = [];
  try {
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (Array.isArray(parsed)) seen = parsed.filter((n): n is number => typeof n === 'number');
  } catch {
    seen = [];
  }
  const firstToday = !seen.includes(ayahId);
  if (firstToday) {
    seen.push(ayahId);
    await setKV(seenKey, JSON.stringify(seen));
  }

  await db.runAsync(
    `INSERT INTO ayah_progress (ayah_id, mastery, read_count, updated_at)
     VALUES (?, 1, 1, ?)
     ON CONFLICT(ayah_id) DO UPDATE SET
       read_count = read_count + 1,
       mastery = MAX(mastery, 1),
       updated_at = excluded.updated_at`,
    ayahId,
    now
  );
  if (firstToday) {
    await db.runAsync(
      `INSERT INTO daily_activity (day, ayat_read) VALUES (?, 1)
       ON CONFLICT(day) DO UPDATE SET ayat_read = ayat_read + 1`,
      day
    );
  }
}

export type ChainState = {
  /** Consecutive days including today (or ending yesterday if today is unstarted). */
  length: number;
  longest: number;
  activeToday: boolean;
};

/**
 * The chain counts consecutive practised days. A day the user missed but
 * covered with a rukhsah still links the chain — see docs/DESIGN.md.
 */
export async function getChain(): Promise<ChainState> {
  const db = await getUserDb();
  const rows = await db.getAllAsync<{ day: string; ayat_read: number; rukhsah: number }>(
    'SELECT day, ayat_read, rukhsah FROM daily_activity ORDER BY day DESC'
  );
  const t = today();
  const activeToday = rows.length > 0 && rows[0].day === t && rows[0].ayat_read > 0;

  let length = 0;
  let cursor = activeToday ? t : null;
  if (!activeToday && rows.length) {
    // A chain stays alive until the end of the following day.
    const yesterday = rows.find((r) => daysBetween(r.day, t) === 1);
    if (yesterday) cursor = yesterday.day;
  }
  if (cursor) {
    const byDay = new Map(rows.map((r) => [r.day, r]));
    let d = cursor;
    while (byDay.has(d)) {
      const r = byDay.get(d)!;
      if (r.ayat_read === 0 && r.rukhsah === 0) break;
      length++;
      const [y, m, dd] = d.split('-').map(Number);
      const prev = new Date(Date.UTC(y, m - 1, dd - 1));
      const pad = (n: number) => String(n).padStart(2, '0');
      d = `${prev.getUTCFullYear()}-${pad(prev.getUTCMonth() + 1)}-${pad(prev.getUTCDate())}`;
    }
  }

  // Longest run over the whole history.
  let longest = 0;
  let run = 0;
  const asc = [...rows].reverse();
  for (let i = 0; i < asc.length; i++) {
    const alive = asc[i].ayat_read > 0 || asc[i].rukhsah > 0;
    if (!alive) {
      run = 0;
      continue;
    }
    run = i > 0 && daysBetween(asc[i - 1].day, asc[i].day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  return { length, longest: Math.max(longest, length), activeToday };
}

export async function getTodayActivity() {
  const db = await getUserDb();
  return (
    (await db.getFirstAsync<{ ayat_read: number; reviews: number; lessons: number }>(
      'SELECT ayat_read, reviews, lessons FROM daily_activity WHERE day = ?',
      today()
    )) ?? { ayat_read: 0, reviews: 0, lessons: 0 }
  );
}

export async function getTotalAyatRead(): Promise<number> {
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(SUM(ayat_read), 0) n FROM daily_activity'
  );
  return row?.n ?? 0;
}
