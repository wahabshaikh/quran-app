#!/usr/bin/env node
/**
 * Exports a compact JSON slice of quran.db for the web Studio.
 *
 * The Studio is a static single-page app with no backend, so it ships its data
 * inline. Rows are stored as tuples rather than objects to keep the payload
 * small — 6236 ayat with translation, transliteration and word arrays.
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');
const DB = path.join(ROOT, 'apps/mobile/assets/db/quran.db');
const OUT = path.join(ROOT, 'apps/studio/src/data');

const db = new DatabaseSync(DB);

const surahs = db
  .prepare(
    `SELECT s.id, s.name_ar, s.name_translit, s.ayah_count,
            COALESCE(n.name, s.name_translit) AS name, n.meaning
       FROM surahs s
       LEFT JOIN surah_names n ON n.surah_id = s.id AND n.lang = 'en'
      ORDER BY s.id`
  )
  .all();

const ayat = db
  .prepare(
    `SELECT a.id, a.surah, a.ayah, a.text, t.text AS tr, tl.text AS tll
       FROM ayahs a
       LEFT JOIN translations t ON t.ayah_id = a.id AND t.edition = 'eng-abdullahyusufal'
       LEFT JOIN transliterations tl ON tl.ayah_id = a.id
      ORDER BY a.id`
  )
  .all();

const words = db.prepare('SELECT ayah_id, text FROM words ORDER BY ayah_id, position').all();
const wordsByAyah = new Map();
for (const w of words) {
  if (!wordsByAyah.has(w.ayah_id)) wordsByAyah.set(w.ayah_id, []);
  wordsByAyah.get(w.ayah_id).push(w.text);
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'surahs.json'), JSON.stringify(surahs));
fs.writeFileSync(
  path.join(OUT, 'ayat.json'),
  JSON.stringify(
    ayat.map((a) => [a.id, a.surah, a.ayah, a.text, a.tr, a.tll, wordsByAyah.get(a.id) ?? []])
  )
);

const mb = (f) => (fs.statSync(path.join(OUT, f)).size / 1e6).toFixed(1);
console.log(`surahs: ${surahs.length}  ayat: ${ayat.length}`);
console.log(`surahs.json ${mb('surahs.json')} MB   ayat.json ${mb('ayat.json')} MB`);
