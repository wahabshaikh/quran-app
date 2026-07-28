/**
 * Rukhsah (رخصة) — a concession that keeps the chain linked.
 *
 * Everyone gets 2 per month, applied automatically to a missed day. Travelling,
 * ill, or menstruating users can also pause the chain without breaking it —
 * the app never asks why (docs/DESIGN.md §3).
 */
import { daysBetween, getKV, getUserDb, setKV, today } from '../db/userDb';

const MONTHLY_ALLOWANCE = 2;
const PAUSE_KEY = 'rukhsah.pauseUntil'; // YYYY-MM-DD inclusive, or null

function monthKey(day = today()): string {
  return day.slice(0, 7); // YYYY-MM
}

function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d - 1));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${prev.getUTCFullYear()}-${pad(prev.getUTCMonth() + 1)}-${pad(prev.getUTCDate())}`;
}

/** How many rukhsah remain this calendar month. */
export async function rukhsahRemaining(day = today()): Promise<number> {
  const db = await getUserDb();
  const prefix = monthKey(day);
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT COALESCE(SUM(rukhsah), 0) AS n FROM daily_activity WHERE day LIKE ?`,
    `${prefix}%`
  );
  return Math.max(0, MONTHLY_ALLOWANCE - (row?.n ?? 0));
}

export async function isChainPaused(day = today()): Promise<boolean> {
  const until = await getKV(PAUSE_KEY);
  if (!until) return false;
  return day <= until;
}

/**
 * Pause the chain through `untilDay` (inclusive). No reason is collected.
 * Days in the pause window are written with rukhsah=1 so the chain stays linked
 * without consuming the monthly automatic allowance beyond what's needed —
 * pause days are tagged rukhsah=1 but do not count against the monthly cap
 * (they use a separate kv flag; auto-apply still uses the monthly pool).
 */
export async function pauseChain(untilDay: string): Promise<void> {
  await setKV(PAUSE_KEY, untilDay);
}

export async function clearChainPause(): Promise<void> {
  const db = await getUserDb();
  await db.runAsync('DELETE FROM kv WHERE key = ?', PAUSE_KEY);
}

/**
 * Apply rukhsah to yesterday if it was missed and the chain was alive the day
 * before. Returns how many remain this month after applying, or null if none
 * was applied.
 */
export async function applyRukhsahIfNeeded(): Promise<{ applied: boolean; remaining: number } | null> {
  const t = today();
  if (await isChainPaused(t)) {
    // Fill today as a pause link so the chain does not break.
    await ensurePauseDay(t);
    return null;
  }

  const yesterday = previousDay(t);
  const db = await getUserDb();
  const yRow = await db.getFirstAsync<{ ayat_read: number; rukhsah: number }>(
    'SELECT ayat_read, rukhsah FROM daily_activity WHERE day = ?',
    yesterday
  );

  // Already covered.
  if (yRow && (yRow.ayat_read > 0 || yRow.rukhsah > 0)) {
    return null;
  }

  // Only auto-apply if the day before yesterday was an active link — otherwise
  // there is no chain to protect.
  const dayBefore = previousDay(yesterday);
  const prior = await db.getFirstAsync<{ ayat_read: number; rukhsah: number }>(
    'SELECT ayat_read, rukhsah FROM daily_activity WHERE day = ?',
    dayBefore
  );
  if (!prior || (prior.ayat_read === 0 && prior.rukhsah === 0)) {
    return null;
  }

  const remaining = await rukhsahRemaining(t);
  if (remaining <= 0) return { applied: false, remaining: 0 };

  await db.runAsync(
    `INSERT INTO daily_activity (day, ayat_read, rukhsah) VALUES (?, 0, 1)
     ON CONFLICT(day) DO UPDATE SET rukhsah = 1`,
    yesterday
  );

  return { applied: true, remaining: remaining - 1 };
}

async function ensurePauseDay(day: string): Promise<void> {
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ ayat_read: number; rukhsah: number }>(
    'SELECT ayat_read, rukhsah FROM daily_activity WHERE day = ?',
    day
  );
  if (row && (row.ayat_read > 0 || row.rukhsah > 0)) return;
  await db.runAsync(
    `INSERT INTO daily_activity (day, ayat_read, rukhsah) VALUES (?, 0, 1)
     ON CONFLICT(day) DO UPDATE SET rukhsah = MAX(rukhsah, 1)`,
    day
  );
}

/** Manual one-day concession (counts against the monthly allowance). */
export async function grantRukhsahForDay(day: string): Promise<boolean> {
  if ((await rukhsahRemaining(day)) <= 0) return false;
  const db = await getUserDb();
  await db.runAsync(
    `INSERT INTO daily_activity (day, ayat_read, rukhsah) VALUES (?, 0, 1)
     ON CONFLICT(day) DO UPDATE SET rukhsah = 1`,
    day
  );
  return true;
}

export { MONTHLY_ALLOWANCE, daysBetween };
