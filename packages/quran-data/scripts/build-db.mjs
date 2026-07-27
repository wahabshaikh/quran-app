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
const TAFSIR_API = 'https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir';

/**
 * Reciters, served by EveryAyah.com.
 *
 * The URL scheme is `{base}/{surah:03}{ayah:03}.mp3`, which is stable and has
 * been for years — it is what most Quran apps use. Audio is never bundled; a
 * surah is downloaded on demand and then plays offline forever.
 *
 * Chosen for range rather than length: a murattal default, a slow teaching
 * recitation for memorisation, a mujawwad for listening, and a warsh riwayah.
 */
const RECITERS = [
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', style: 'Murattal', bitrate: '128kbps',
    url: 'https://everyayah.com/data/Alafasy_128kbps' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', style: 'Murattal', bitrate: '128kbps',
    url: 'https://everyayah.com/data/Husary_128kbps' },
  { id: 'husary_mujawwad', name: 'Mahmoud Khalil Al-Husary', style: 'Mujawwad', bitrate: '64kbps',
    url: 'https://everyayah.com/data/Husary_Mujawwad_64kbps' },
  { id: 'husary_muallim', name: 'Al-Husary (teaching pace)', style: "Mu'allim", bitrate: '128kbps',
    url: 'https://everyayah.com/data/Husary_Muallim_128kbps' },
  { id: 'minshawi', name: 'Mohamed Siddiq Al-Minshawi', style: 'Murattal', bitrate: '128kbps',
    url: 'https://everyayah.com/data/Minshawy_Murattal_128kbps' },
  { id: 'minshawi_mujawwad', name: 'Al-Minshawi', style: 'Mujawwad', bitrate: '64kbps',
    url: 'https://everyayah.com/data/Minshawy_Mujawwad_64kbps' },
  { id: 'sudais', name: 'Abdul Rahman Al-Sudais', style: 'Murattal', bitrate: '192kbps',
    url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps' },
  { id: 'shatri', name: 'Abu Bakr Ash-Shatri', style: 'Murattal', bitrate: '128kbps',
    url: 'https://everyayah.com/data/Abu_Bakr_Ash-Shaatree_128kbps' },
  { id: 'ajamy', name: 'Ahmed ibn Ali Al-Ajamy', style: 'Murattal', bitrate: '128kbps',
    url: 'https://everyayah.com/data/Ahmed_ibn_Ali_al-Ajamy_128kbps' },
  { id: 'ghamadi', name: 'Saad Al-Ghamdi', style: 'Murattal', bitrate: '40kbps',
    url: 'https://everyayah.com/data/Ghamadi_40kbps' },
  { id: 'shuraim', name: 'Saud Ash-Shuraim', style: 'Murattal', bitrate: '128kbps',
    url: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps' },
  { id: 'basfar', name: 'Abdullah Basfar', style: 'Murattal', bitrate: '32kbps',
    url: 'https://everyayah.com/data/Abdullah_Basfar_32kbps' },
  { id: 'warsh_dossary', name: 'Yassin Al-Dossary (Warsh)', style: 'Warsh riwayah', bitrate: '128kbps',
    url: 'https://everyayah.com/data/warsh_yassin_al_jazaery_64kbps' },
];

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

async function fetchBinary(url, name) {
  fs.mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, name);
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return file;
  process.stdout.write(`   ↓ ${name} … `);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
  console.log(`${(buf.length / 1e6).toFixed(1)} MB`);
  return file;
}

/**
 * Word-by-word English gloss from NoorBayan/Quranic (MIT).
 *
 * The upstream token file is a RAR; we cache a compact TSV keyed by
 * surah:ayah:word so rebuilds stay fast and do not need `unrar` once seeded.
 * If the TSV is missing, try to extract the RAR (requires `unrar` on PATH).
 */
async function ensureWbwGlossCache() {
  const vendorPath = path.join(__dirname, '../vendor/wbw-en-gloss.tsv');
  if (fs.existsSync(vendorPath) && fs.statSync(vendorPath).size > 100_000) {
    return fs.readFileSync(vendorPath, 'utf8');
  }

  const tsvPath = path.join(CACHE, 'wbw-en-gloss.tsv');
  if (fs.existsSync(tsvPath) && fs.statSync(tsvPath).size > 100_000) {
    return fs.readFileSync(tsvPath, 'utf8');
  }

  const rarUrl =
    'https://raw.githubusercontent.com/NoorBayan/Quranic/main/corpus/Quranic.rar';
  const rarPath = await fetchBinary(rarUrl, 'Quranic.rar');

  const { execFileSync } = await import('node:child_process');
  const tmpDir = path.join(CACHE, 'noorbayan-extract');
  fs.mkdirSync(tmpDir, { recursive: true });
  try {
    execFileSync('unrar', ['e', '-o+', rarPath, tmpDir], { stdio: 'pipe' });
  } catch {
    throw new Error(
      'wbw gloss: need packages/quran-data/.cache/wbw-en-gloss.tsv or `unrar` to extract Quranic.rar'
    );
  }
  const csvPath = path.join(tmpDir, 'Quranic.csv');
  if (!fs.existsSync(csvPath)) throw new Error('Quranic.csv missing after unrar');

  // UTF-16 TSV. Aggregate token-level `trans` into word-level glosses.
  const text = fs.readFileSync(csvPath, 'utf16le');
  const lines = text.split(/\r?\n/);
  const header = lines[0].replace(/^\uFEFF/, '').split('\t');
  const idx = Object.fromEntries(header.map((h, i) => [h.trim(), i]));
  const need = ['chapter_id', 'verse_id', 'word_id', 'trans'];
  for (const k of need) {
    if (idx[k] === undefined) throw new Error(`Quranic.csv missing column ${k}`);
  }

  const byWord = new Map();
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    if (cols.length < header.length) continue;
    const s = Number(cols[idx.chapter_id]);
    const a = Number(cols[idx.verse_id]);
    const w = Number(cols[idx.word_id]);
    if (!s || !a || !w) continue;
    const tr = (cols[idx.trans] || '').trim();
    if (!tr || tr === '_') continue;
    const key = `${s}:${a}:${w}`;
    if (!byWord.has(key)) byWord.set(key, []);
    byWord.get(key).push(tr);
  }

  const out = ['# source: NoorBayan/Quranic (MIT) corpus/Quranic.csv trans column'];
  for (const [key, parts] of [...byWord.entries()].sort()) {
    out.push(`${key}\t${parts.join(' ')}`);
  }
  fs.writeFileSync(tsvPath, out.join('\n') + '\n');
  return fs.readFileSync(tsvPath, 'utf8');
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
-- gloss: short English meaning under each word (NoorBayan/Quranic, MIT).
CREATE TABLE words (
  id       INTEGER PRIMARY KEY,
  ayah_id  INTEGER NOT NULL REFERENCES ayahs(id),
  position INTEGER NOT NULL,
  text     TEXT NOT NULL,
  root     TEXT,
  lemma    TEXT,
  pos      TEXT,
  features TEXT,
  gloss    TEXT
);
CREATE INDEX idx_words_ayah ON words(ayah_id);
CREATE INDEX idx_words_root ON words(root);

-- Catalogue of available tafsirs. The texts themselves are downloaded on
-- demand (~20 MB per edition), but the catalogue ships so the picker works
-- offline and users can see what exists before committing to a download.
CREATE TABLE tafsirs (
  slug     TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  author   TEXT,
  lang     TEXT NOT NULL,
  source   TEXT
);
CREATE INDEX idx_tafsirs_lang ON tafsirs(lang);

-- Reciters, likewise catalogued offline, audio fetched on demand.
CREATE TABLE reciters (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  style     TEXT,
  bitrate   TEXT,
  -- URL template with {surah} and {ayah} zero-padded to 3.
  url       TEXT NOT NULL,
  bundled   INTEGER NOT NULL DEFAULT 0
);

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

    // Word-by-word English gloss from NoorBayan/Quranic (MIT).
    // Cached as a compact TSV produced from corpus/Quranic.rar; rebuildable.
    const glossByKey = new Map();
    try {
      const glossTsv = await ensureWbwGlossCache();
      for (const line of glossTsv.split('\n')) {
        if (!line.trim() || line.startsWith('#')) continue;
        const tab = line.indexOf('\t');
        if (tab < 0) continue;
        glossByKey.set(line.slice(0, tab), line.slice(tab + 1));
      }
      log(`gloss cache: ${glossByKey.size} entries`);
    } catch (e) {
      log(`gloss SKIPPED (${e.message})`);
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
      'INSERT INTO words (ayah_id, position, text, root, lemma, pos, features, gloss) VALUES (?,?,?,?,?,?,?,?)'
    );
    db.exec('BEGIN');
    let n = 0;
    let withGloss = 0;
    for (const [key, rec] of words) {
      const [s, a, w] = key.split(':');
      const ayahId = ayahIdByRef.get(`${s}:${a}`);
      if (!ayahId) continue;
      const gloss = glossByKey.get(key) ?? null;
      if (gloss) withGloss++;
      insWord.run(ayahId, Number(w), rec.text, rec.root, rec.lemma, rec.pos, rec.feats.join(' '), gloss);
      n++;
    }
    db.exec('COMMIT');
    log(`${n} words (${withGloss} with gloss)`);
    // Fail rather than ship a half-populated gloss column.
    if (withGloss < 70_000) {
      throw new Error(`gloss coverage ${withGloss}/77429 below 70k floor — check NoorBayan cache`);
    }
  } catch (e) {
    console.error(`   morphology/gloss failed: ${e.message}`);
    throw e;
  }

  // -- 5b. Tafsir catalogue ------------------------------------------------
  console.log('5b. Tafsir catalogue');
  try {
    const tafsirs = await fetchJson(`${TAFSIR_API}/editions.json`, 'tafsir-editions.json');
    const insTafsir = db.prepare(
      'INSERT OR REPLACE INTO tafsirs (slug, name, author, lang, source) VALUES (?,?,?,?,?)'
    );
    db.exec('BEGIN');
    for (const t of tafsirs) {
      insTafsir.run(t.slug, t.name, t.author_name ?? null, t.language_name ?? '', t.source ?? null);
    }
    db.exec('COMMIT');
    const langs = new Set(tafsirs.map((t) => t.language_name));
    log(`${tafsirs.length} tafsirs across ${langs.size} languages`);
  } catch (e) {
    log(`SKIPPED (${e.message}) — tafsir picker will be empty`);
  }

  // -- 5c. Reciters --------------------------------------------------------
  console.log('5c. Reciters');
  const insReciter = db.prepare(
    'INSERT OR REPLACE INTO reciters (id, name, style, bitrate, url, bundled) VALUES (?,?,?,?,?,?)'
  );
  db.exec('BEGIN');
  for (const r of RECITERS) {
    insReciter.run(r.id, r.name, r.style ?? null, r.bitrate ?? null, r.url, 0);
  }
  db.exec('COMMIT');
  log(`${RECITERS.length} reciters`);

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
