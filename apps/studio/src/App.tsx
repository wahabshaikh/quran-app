import React, { useEffect, useMemo, useState } from 'react';
import { Player } from '@remotion/player';
import { AyahVideo, DEFAULT_PROPS, type Animation, type Layer, type WordStyle } from './remotion/AyahVideo';
import { BACKGROUNDS, FORMATS, type BackgroundId, type FormatId } from './remotion/backgrounds';
import surahsRaw from './data/surahs.json';
import ayatRaw from './data/ayat.json';
import './studio.css';

type SurahRow = {
  id: number;
  name_ar: string;
  name_translit: string;
  ayah_count: number;
  name: string;
  meaning: string | null;
};

/** [id, surah, ayah, arabic, translation, transliteration, words] */
type AyahTuple = [number, number, number, string, string | null, string | null, string[]];

const surahs = surahsRaw as SurahRow[];
const ayat = ayatRaw as AyahTuple[];

const FPS = 30;
const DURATION_SECONDS = 8;

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const [surah, setSurah] = useState(Number(params.get('s')) || 1);
  const [ayah, setAyah] = useState(Number(params.get('a')) || 1);

  const [layers, setLayers] = useState<Layer[]>(['arabic', 'translation']);
  const [wordStyle, setWordStyle] = useState<WordStyle>('simple');
  const [animation, setAnimation] = useState<Animation>('rise');
  const [background, setBackground] = useState<BackgroundId>('parchment');
  const [format, setFormat] = useState<FormatId>('story');
  const [arabicSize, setArabicSize] = useState(74);

  const surahMeta = surahs.find((s) => s.id === surah) ?? surahs[0];

  // Clamp the ayah when the surah changes so the state is never invalid.
  useEffect(() => {
    if (ayah > surahMeta.ayah_count) setAyah(1);
  }, [surah, surahMeta.ayah_count, ayah]);

  const row = useMemo(
    () => ayat.find((a) => a[1] === surah && a[2] === ayah) ?? ayat[0],
    [surah, ayah]
  );

  // Keep the URL in sync so any state is a shareable link — the whole point.
  useEffect(() => {
    const q = new URLSearchParams({
      s: String(surah),
      a: String(ayah),
      bg: background,
      st: wordStyle,
      an: animation,
      f: format,
    });
    window.history.replaceState(null, '', `?${q}`);
  }, [surah, ayah, background, wordStyle, animation, format]);

  const inputProps = useMemo(
    () => ({
      ...DEFAULT_PROPS,
      arabic: row[3],
      translation: row[4] ?? '',
      transliteration: row[5] ?? '',
      words: row[6] ?? [],
      reference: `${surahMeta.name} ${surah}:${ayah}`,
      layers,
      wordStyle,
      animation,
      background,
      arabicSize,
    }),
    [row, surahMeta.name, surah, ayah, layers, wordStyle, animation, background, arabicSize]
  );

  const fmt = FORMATS[format];

  const toggleLayer = (l: Layer) =>
    setLayers((cur) => (cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l]));

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href).catch(() => {});
  };

  const renderCommand = `npm run render -- --props='${JSON.stringify({
    s: surah,
    a: ayah,
    background,
    wordStyle,
    animation,
    format,
  })}'`;

  return (
    <div className="studio">
      <header className="bar">
        <div className="brand">
          <span className="mark">سَنَد</span>
          <span className="name">Sanad Studio</span>
        </div>
        <p className="tag">Make a Qur'an video. Free, no sign-up.</p>
      </header>

      <main className="layout">
        <section className="stage">
          <div className="player-frame" style={{ aspectRatio: `${fmt.width} / ${fmt.height}` }}>
            <Player
              component={AyahVideo}
              inputProps={inputProps}
              durationInFrames={FPS * DURATION_SECONDS}
              fps={FPS}
              compositionWidth={fmt.width}
              compositionHeight={fmt.height}
              style={{ width: '100%', height: '100%' }}
              controls
              loop
              autoPlay
            />
          </div>
        </section>

        <aside className="panel">
          <Field label="Surah">
            <select value={surah} onChange={(e) => setSurah(Number(e.target.value))}>
              {surahs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.name} — {s.name_ar}
                </option>
              ))}
            </select>
          </Field>

          <Field label={`Ayah (1–${surahMeta.ayah_count})`}>
            <input
              type="number"
              min={1}
              max={surahMeta.ayah_count}
              value={ayah}
              onChange={(e) =>
                setAyah(Math.min(surahMeta.ayah_count, Math.max(1, Number(e.target.value) || 1)))
              }
            />
          </Field>

          <Field label="Show">
            <div className="chips">
              {(['arabic', 'transliteration', 'translation'] as Layer[]).map((l) => (
                <button
                  key={l}
                  className={layers.includes(l) ? 'chip on' : 'chip'}
                  onClick={() => toggleLayer(l)}
                >
                  {l}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Arabic style">
            <div className="chips">
              {(['simple', 'wbw'] as WordStyle[]).map((s) => (
                <button
                  key={s}
                  className={wordStyle === s ? 'chip on' : 'chip'}
                  onClick={() => setWordStyle(s)}
                >
                  {s === 'wbw' ? 'word by word' : 'simple'}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Animation">
            <div className="chips">
              {(['rise', 'fade', 'reveal', 'still'] as Animation[]).map((a) => (
                <button
                  key={a}
                  className={animation === a ? 'chip on' : 'chip'}
                  onClick={() => setAnimation(a)}
                >
                  {a}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Background">
            <div className="swatches">
              {(Object.keys(BACKGROUNDS) as BackgroundId[]).map((b) => (
                <button
                  key={b}
                  title={BACKGROUNDS[b].label}
                  className={background === b ? 'swatch on' : 'swatch'}
                  style={{ background: BACKGROUNDS[b].css }}
                  onClick={() => setBackground(b)}
                />
              ))}
            </div>
          </Field>

          <Field label="Format">
            <div className="chips">
              {(Object.keys(FORMATS) as FormatId[]).map((f) => (
                <button
                  key={f}
                  className={format === f ? 'chip on' : 'chip'}
                  onClick={() => setFormat(f)}
                >
                  {FORMATS[f].label}
                </button>
              ))}
            </div>
          </Field>

          <Field label={`Arabic size — ${arabicSize}px`}>
            <input
              type="range"
              min={40}
              max={130}
              value={arabicSize}
              onChange={(e) => setArabicSize(Number(e.target.value))}
            />
          </Field>

          <div className="actions">
            <button className="primary" onClick={copyLink}>
              Copy shareable link
            </button>
            <details>
              <summary>Export MP4</summary>
              <p className="hint">
                Video rendering runs in Node, not the browser. Run this from{' '}
                <code>apps/studio</code>:
              </p>
              <pre>{renderCommand}</pre>
            </details>
          </div>

          <p className="footnote">
            Every video carries a small watermark. Sanad is free forever, with no ads.
          </p>
        </aside>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
