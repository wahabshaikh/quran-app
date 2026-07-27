import { getUserDb, today } from '../db/userDb';

export async function getCompletedLessons(): Promise<Set<string>> {
  const db = await getUserDb();
  const rows = await db.getAllAsync<{ lesson_id: string }>('SELECT lesson_id FROM lesson_progress');
  return new Set(rows.map((r) => r.lesson_id));
}

export async function completeLesson(lessonId: string, score: number): Promise<void> {
  const db = await getUserDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO lesson_progress (lesson_id, completed_at, score) VALUES (?, ?, ?)',
    lessonId,
    new Date().toISOString(),
    score
  );
  await db.runAsync(
    `INSERT INTO daily_activity (day, lessons) VALUES (?, 1)
     ON CONFLICT(day) DO UPDATE SET lessons = lessons + 1`,
    today()
  );
}
