#!/usr/bin/env node
/**
 * Builds the bundled, read-only `quran.db` shipped inside the app.
 *
 * Run:  node packages/quran-data/scripts/build-db.mjs
 * Out:  apps/mobile/assets/db/quran.db
 *
 * Design notes
 * ------------
 * - Downloads are cached in .cache/ so re-runs are fast and offline-capable.
 * - Every source is pinned and attributed; see docs/DATA.md.
 * - Tajweed is COMPUTED from the exact text we ship (see tajweed-engine.mjs),
 *   never imported from a dataset indexed against a different text encoding.
 * - The DB is content-only. User progress lives in a separate runtime DB so that
 *   shipping a new quran.db in an app update never risks user data.
 */

import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { annotateAyah } from './tajweed-engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');
const CACHE = path.join(__dirname, '../.cache');
const OUT_DIR = path.join(ROOT, 'apps/mobile/assets/db');
const OUT = path.join(OUT_DIR, 'quran.db');

const QURAN_API = 'https://raw.githubusercontent.com/fawazahmed0/quran-api/1';
const MORPHOLOGY_URL =
  'https://raw.githubusercontent.com/mustafa0x/quran-morphology/master/quran-morphology.txt';

/** Editions bundled in the base app. Everything else is a download. */
const BUNDLED_TRANSLATIONS = [
  // Public-domain (1934). Placeholder default — see docs/DATA.md licensing task
  // before public release; we want Khattab or Abdel Haleem with permission.
  { id: 'eng-abdullahyusufal', lang: 'en' },
];

const TOTAL_AYAT = 6236;

/** Standard 30-juz start points (surah, ayah). */
const JUZ_STARTS = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111],
  [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75],
  [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32],
  [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

/** Ayat of prostration (sajdah) — surah:ayah. */
const SAJDAH = new Set([
  '7:206', '13:15', '16:50', '17:109', '19:58', '22:18', '22:77', '25:60',
  '27:26', '32:15', '38:24', '41:38', '53:62', '84:21', '96:19',
]);

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const log = (...a) => console.log('  ', ...a);

async function fetchCached(url, name) {
  fs.mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, name);
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return fs.readFileSync(file, 'utf8');
  process.stdout.write(`   ↓ ${name} … `);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  const body = await res.text();
  fs.writeFileSync(file, body);
  console.log(`${(body.length / 1e6).toFixed(1)} MB`);
  return body;
}

async function fetchJson(url, name) {
  return JSON.parse(await fetchCached(url, name));
}

// ---------------------------------------------------------------------------
// schema
// ---------------------------------------------------------------------------

const SCHEMA = `
PRAGMA journal_mode = DELETE;
PRAGMA foreign_keys = ON;

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE surahs (
  id                INTEGER PRIMARY KEY,
  name_ar           TEXT NOT NULL,
  name_translit     TEXT NOT NULL,
  revelation_place  TEXT NOT NULL,
  ayah_count        INTEGER NOT NULL,
  first_ayah_id     INTEGER NOT NULL
);

-- Localised surah names. lang is a BCP-47 code.
CREATE TABLE surah_names (
  surah_id INTEGER NOT NULL REFERENCES surahs(id),
  lang     TEXT NOT NULL,
  name     TEXT NOT NULL,
  meaning  TEXT,
  PRIMARY KEY (surah_id, lang)
);

-- id is the canonical 1..6236 ayah index, so ordering is free.
CREATE TABLE ayahs (
  id     INTEGER PRIMARY KEY,
  surah  INTEGER NOT NULL REFERENCES surahs(id),
  ayah   INTEGER NOT NULL,
  text   TEXT NOT NULL,
  juz    INTEGER NOT NULL,
  sajdah INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX idx_ayahs_ref ON ayahs(surah, ayah);
CREATE INDEX idx_ayahs_juz ON ayahs(juz);

CREATE TABLE editions (
  id        TEXT PRIMARY KEY,
  kind      TEXT NOT NULL,          -- 'translation' | 'transliteration' | 'tafsir'
  lang      TEXT NOT NULL,
  name      TEXT NOT NULL,
  author    TEXT,
  direction TEXT NOT NULL DEFAULT 'ltr',
  source    TEXT,
  bundled   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE translations (
  edition TEXT NOT NULL REFERENCES editions(id),
  ayah_id INTEGER NOT NULL REFERENCES ayahs(id),
  text    TEXT NOT NULL,
  PRIMARY KEY (edition, ayah_id)
);

CREATE TABLE transliterations (
  ayah_id INTEGER PRIMARY KEY REFERENCES ayahs(id),
  text    TEXT NOT NULL
);

-- One row per Qur'anic word, with its morphology. Powers the word inspector.
CREATE TABLE words (
  id       INTEGER PRIMARY KEY,
  ayah_id  INTEGER NOT NULL REFERENCES ayahs(id),
  position INTEGER NOT NULL,
  text     TEXT NOT NULL,
  root     TEXT,
  lemma    TEXT,
  pos      TEXT,
  features TEXT
);
CREATE INDEX idx_words_ayah ON words(ayah_id);
CREATE INDEX idx_words_root ON words(root);

-- Character-range tajweed spans, computed against ayahs.text.
CREATE TABLE tajweed (
  ayah_id    INTEGER NOT NULL REFERENCES ayahs(id),
  rule       TEXT NOT NULL,
  start      INTEGER NOT NULL,
  end        INTEGER NOT NULL,
  confidence TEXT NOT NULL
);
CREATE INDEX idx_tajweed_ayah ON tajweed(ayah_id);
CREATE INDEX idx_tajweed_rule ON tajweed(rule);
`;

// ---------------------------------------------------------------------------
// build
// ---------------------------------------------------------------------------

async function main() {
  console.log('\nBuilding quran.db\n');

  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (fs.existsSync(OUT)) fs.unlinkSync(OUT);
  const db = new DatabaseSync(OUT);
  db.exec(SCHEMA);

  // -- 1. Arabic text ------------------------------------------------------
  console.log('1. Arabic text');
  const uthmani = (await fetchJson(`${QURAN_API}/editions/ara-quranuthmanihaf.json`, 'uthmani.json')).quran;
  if (uthmani.length !== TOTAL_AYAT) throw new Error(`expected ${TOTAL_AYAT} ayat, got ${uthmani.length}`);

  const juzOf = (s, a) => {
    let j = 1;
    for (let k = 0; k < JUZ_STARTS.length; k++) {
      const [js, ja] = JUZ_STARTS[k];
      if (s > js || (s === js && a >= ja)) j = k + 1;
    }
    return j;
  };

  // Surahs must exist before ayahs (foreign key), so aggregate first.
  const surahAgg = new Map();
  uthmani.forEach((v, i) => {
    if (!surahAgg.has(v.chapter)) surahAgg.set(v.chapter, { count: 0, first: i + 1 });
    surahAgg.get(v.chapter).count++;
  });

  console.log('2. Surah metadata');
  const surahMeta = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../vendor/surahs.json'), 'utf8')
  );
  const insSurah = db.prepare(
    'INSERT INTO surahs (id, name_ar, name_translit, revelation_place, ayah_count, first_ayah_id) VALUES (?,?,?,?,?,?)'
  );
  const insName = db.prepare(
    'INSERT OR REPLACE INTO surah_names (surah_id, lang, name, meaning) VALUES (?,?,?,?)'
  );
  db.exec('BEGIN');
  let nameRows = 0;
  for (const c of surahMeta) {
    const agg = surahAgg.get(c.id);
    // Cross-check two independent sources; a mismatch means one of them is wrong.
    if (agg.count !== c.ayah_count) {
      throw new Error(`surah ${c.id}: text has ${agg.count} ayat, metadata says ${c.ayah_count}`);
    }
    insSurah.run(c.id, c.name_ar, c.translit,
      c.type === 'meccan' ? 'makkah' : 'madinah', agg.count, agg.first);
    for (const [lang, n] of Object.entries(c.names)) {
      insName.run(c.id, lang, n.name, n.meaning);
      nameRows++;
    }
  }
  db.exec('COMMIT');
  log(`114 surahs, ${nameRows} localised names`);

  console.log('   ayat →');
  const insAyah = db.prepare(
    'INSERT INTO ayahs (id, surah, ayah, text, juz, sajdah) VALUES (?, ?, ?, ?, ?, ?)'
  );
  db.exec('BEGIN');
  uthmani.forEach((v, i) => {
    insAyah.run(i + 1, v.chapter, v.verse, v.text, juzOf(v.chapter, v.verse),
      SAJDAH.has(`${v.chapter}:${v.verse}`) ? 1 : 0);
  });
  db.exec('COMMIT');
  log(`${uthmani.length} ayat`);

  // -- 3. Translations -----------------------------------------------------
  console.log('3. Translations');
  const allEditions = await fetchJson(`${QURAN_API}/editions.json`, 'editions.json');
  const byId = new Map(Object.values(allEditions).map((e) => [e.name, e]));

  const insEdition = db.prepare(
    'INSERT OR REPLACE INTO editions (id, kind, lang, name, author, direction, source, bundled) VALUES (?,?,?,?,?,?,?,?)'
  );
  // Record every available edition so the download UI can list them offline.
  db.exec('BEGIN');
  for (const e of Object.values(allEditions)) {
    insEdition.run(e.name, 'translation', e.language ?? '', e.name, e.author ?? null,
      e.direction ?? 'ltr', e.source ?? null, 0);
  }
  db.exec('COMMIT');
  log(`${Object.keys(allEditions).length} editions catalogued`);

  const insTr = db.prepare('INSERT INTO translations (edition, ayah_id, text) VALUES (?,?,?)');
  for (const { id } of BUNDLED_TRANSLATIONS) {
    const data = (await fetchJson(`${QURAN_API}/editions/${id}.json`, `${id}.json`)).quran;
    db.exec('BEGIN');
    data.forEach((v, i) => insTr.run(id, i + 1, v.text));
    db.prepare('UPDATE editions SET bundled = 1 WHERE id = ?').run(id);
    db.exec('COMMIT');
    log(`${id}: ${data.length} ayat (bundled)`);
  }

  // -- 4. Transliteration --------------------------------------------------
  console.log('4. Transliteration');
  try {
    const translit = (await fetchJson(`${QURAN_API}/editions/ara-quran-la1.json`, 'translit.json')).quran;
    const insTl = db.prepare('INSERT OR REPLACE INTO transliterations (ayah_id, text) VALUES (?,?)');
    db.exec('BEGIN');
    translit.forEach((v, i) => insTl.run(i + 1, v.text));
    db.exec('COMMIT');
    log(`${translit.length} ayat`);
  } catch (e) {
    log(`SKIPPED (${e.message}) — reader will hide the transliteration toggle`);
  }

  // -- 5. Morphology -------------------------------------------------------
  console.log('5. Morphology / grammar');
  try {
    const raw = await fetchCached(MORPHOLOGY_URL, 'morphology.txt');
    const ayahIdByRef = new Map();
    for (const r of db.prepare('SELECT id, surah, ayah FROM ayahs').all()) {
      ayahIdByRef.set(`${r.surah}:${r.ayah}`, r.id);
    }

    /** Group segment rows into whole words. */
    const words = new Map(); // "s:a:w" -> {text, root, lemma, pos, feats}
    for (const line of raw.split('\n')) {
      if (!line.trim() || line.startsWith('#')) continue;
      const [loc, text, tag, feats = ''] = line.split('\t');
      const parts = loc.split(':');
      if (parts.length < 4) continue;
      const [s, a, w] = parts;
      const key = `${s}:${a}:${w}`;
      if (!words.has(key)) words.set(key, { text: '', root: null, lemma: null, pos: null, feats: [] });
      const rec = words.get(key);
      rec.text += text ?? '';
      const root = /ROOT:([^|\s]+)/.exec(feats)?.[1];
      const lemma = /LEM:([^|\s]+)/.exec(feats)?.[1];
      if (root && !rec.root) rec.root = root;
      if (lemma && !rec.lemma) rec.lemma = lemma;
      // The head segment is the one that isn't a prefix/suffix.
      if (!/PREF|SUFF/.test(feats)) rec.pos = tag;
      if (feats) rec.feats.push(feats);
    }

    const insWord = db.prepare(
      'INSERT INTO words (ayah_id, position, text, root, lemma, pos, features) VALUES (?,?,?,?,?,?,?)'
    );
    db.exec('BEGIN');
    let n = 0;
    for (const [key, rec] of words) {
      const [s, a, w] = key.split(':');
      const ayahId = ayahIdByRef.get(`${s}:${a}`);
      if (!ayahId) continue;
      insWord.run(ayahId, Number(w), rec.text, rec.root, rec.lemma, rec.pos, rec.feats.join(' '));
      n++;
    }
    db.exec('COMMIT');
    log(`${n} words`);
  } catch (e) {
    log(`SKIPPED (${e.message}) — word inspector will show tajweed only`);
  }

  // -- 6. Tajweed (computed) ----------------------------------------------
  console.log('6. Tajweed (computed against shipped text)');
  const insTaj = db.prepare(
    'INSERT INTO tajweed (ayah_id, rule, start, end, confidence) VALUES (?,?,?,?,?)'
  );
  const counts = {};
  db.exec('BEGIN');
  let spanTotal = 0;
  for (const row of db.prepare('SELECT id, text FROM ayahs').all()) {
    for (const sp of annotateAyah(row.text)) {
      insTaj.run(row.id, sp.rule, sp.start, sp.end, sp.confidence);
      counts[sp.rule] = (counts[sp.rule] ?? 0) + 1;
      spanTotal++;
    }
  }
  db.exec('COMMIT');
  log(`${spanTotal} spans`);
  for (const [r, c] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
    log(`   ${r.padEnd(20)} ${c}`);
  }

  // -- 7. Validate ---------------------------------------------------------
  console.log('7. Validation');
  const checks = [
    ['ayat', 'SELECT COUNT(*) c FROM ayahs', TOTAL_AYAT],
    ['surahs', 'SELECT COUNT(*) c FROM surahs', 114],
  ];
  for (const [label, sql, expected] of checks) {
    const got = db.prepare(sql).get().c;
    if (got !== expected) throw new Error(`${label}: expected ${expected}, got ${got}`);
    log(`✓ ${label} = ${got}`);
  }
  // Every tajweed span must lie inside its ayah's text.
  const bad = db.prepare(`
    SELECT COUNT(*) c FROM tajweed t JOIN ayahs a ON a.id = t.ayah_id
    WHERE t.end > LENGTH(a.text) OR t.start < 0 OR t.end <= t.start
  `).get().c;
  if (bad > 0) throw new Error(`${bad} tajweed spans are out of bounds`);
  log('✓ all tajweed spans in bounds');

  // Iqlab occurs in a well-known, small, fixed number of places in the Qur'an
  // (~270). It is the tightest rule we have — noon sakinah or tanween followed
  // by a single letter — so it is an excellent canary for encoding regressions.
  // If this drifts, the diacritic handling in tajweed-engine.mjs has broken.
  const iqlab = db.prepare("SELECT COUNT(*) c FROM tajweed WHERE rule='iqlab'").get().c;
  if (iqlab < 250 || iqlab > 300) {
    throw new Error(`iqlab count ${iqlab} outside expected 250-300 — check diacritic handling`);
  }
  log(`✓ iqlab = ${iqlab} (expected ~270)`);

  db.prepare('INSERT OR REPLACE INTO meta (key,value) VALUES (?,?)').run('schema_version', '1');
  db.prepare('INSERT OR REPLACE INTO meta (key,value) VALUES (?,?)').run('built_at', new Date().toISOString());
  db.prepare('INSERT OR REPLACE INTO meta (key,value) VALUES (?,?)').run('text_edition', 'ara-quranuthmanihaf');

  db.exec('VACUUM');
  db.close();

  const mb = (fs.statSync(OUT).size / 1e6).toFixed(1);
  console.log(`\n✅ ${OUT}  (${mb} MB)\n`);
}

main().catch((e) => {
  console.error('\n❌ build failed:', e.message, '\n');
  process.exit(1);
});
