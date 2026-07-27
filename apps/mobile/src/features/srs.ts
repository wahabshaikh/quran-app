/**
 * Spaced repetition for memorisation (hifz).
 *
 * SM-2, with two deliberate departures from the textbook algorithm:
 *
 *  1. A lapse does not reset the interval to zero. Forgetting an ayah you have
 *     recited a hundred times should not send you back to day one — that is
 *     demoralising and, for scripture, actively discouraging. We multiply the
 *     interval down instead.
 *  2. There is no penalty *display*. The grade adjusts scheduling silently;
 *     the user never sees a score. See docs/DESIGN.md §3.
 */
import { getUserDb, today } from '../db/userDb';
import type { ReviewCard } from '../db/types';

export type Grade = 'again' | 'hard' | 'good' | 'easy';

const GRADE_Q: Record<Grade, number> = { again: 2, hard: 3, good: 4, easy: 5 };

export function schedule(card: Pick<ReviewCard, 'ease' | 'interval_days' | 'reps'>, grade: Grade) {
  const q = GRADE_Q[grade];
  let { ease, interval_days: interval, reps } = card;

  // Standard SM-2 ease adjustment, floored so a card can never become unusable.
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  if (grade === 'again') {
    // Soften rather than reset — see note 1 above.
    interval = Math.max(1, interval * 0.4);
    reps = Math.max(0, reps - 1);
  } else if (reps === 0) {
    interval = grade === 'easy' ? 3 : 1;
    reps = 1;
  } else if (reps === 1) {
    interval = grade === 'easy' ? 8 : 4;
    reps = 2;
  } else {
    interval = interval * ease * (grade === 'hard' ? 0.7 : grade === 'easy' ? 1.3 : 1);
    reps += 1;
  }

  interval = Math.min(interval, 365);

  const due = new Date();
  due.setDate(due.getDate() + Math.max(1, Math.round(interval)));

  return { ease, interval_days: interval, reps, due_at: due.toISOString().slice(0, 10) };
}

export async function addToMemorisation(ayahId: number): Promise<void> {
  const db = await getUserDb();
  await db.runAsync(
    `INSERT OR IGNORE INTO review_cards (ayah_id, mastery, ease, interval_days, reps, due_at)
     VALUES (?, 1, 2.5, 0, 0, ?)`,
    ayahId,
    today()
  );
}

export async function removeFromMemorisation(ayahId: number): Promise<void> {
  const db = await getUserDb();
  await db.runAsync('DELETE FROM review_cards WHERE ayah_id = ?', ayahId);
}

export async function getDueCards(limit = 30): Promise<ReviewCard[]> {
  const db = await getUserDb();
  return db.getAllAsync<ReviewCard>(
    'SELECT * FROM review_cards WHERE due_at <= ? ORDER BY due_at, ayah_id LIMIT ?',
    today(),
    limit
  );
}

export async function countDue(): Promise<number> {
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) n FROM review_cards WHERE due_at <= ?',
    today()
  );
  return row?.n ?? 0;
}

export async function countMemorising(): Promise<number> {
  const db = await getUserDb();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) n FROM review_cards');
  return row?.n ?? 0;
}

export async function gradeCard(ayahId: number, grade: Grade): Promise<void> {
  const db = await getUserDb();
  const card = await db.getFirstAsync<ReviewCard>(
    'SELECT * FROM review_cards WHERE ayah_id = ?',
    ayahId
  );
  if (!card) return;

  const next = schedule(card, grade);
  // Mastery creeps up with successful reps and never falls below "read".
  const mastery = grade === 'again' ? Math.max(1, card.mastery - 1) : Math.min(5, card.mastery + (next.reps > 3 ? 1 : 0));

  await db.runAsync(
    `UPDATE review_cards
        SET ease = ?, interval_days = ?, reps = ?, due_at = ?, mastery = ?, last_reviewed_at = ?
      WHERE ayah_id = ?`,
    next.ease,
    next.interval_days,
    next.reps,
    next.due_at,
    mastery,
    new Date().toISOString(),
    ayahId
  );

  await db.runAsync(
    `INSERT INTO daily_activity (day, reviews) VALUES (?, 1)
     ON CONFLICT(day) DO UPDATE SET reviews = reviews + 1`,
    today()
  );
}
