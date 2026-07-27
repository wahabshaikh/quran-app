#!/usr/bin/env node
/**
 * Renders an ayah video to MP4.
 *
 * Remotion renders in Node (via headless Chromium), not in the browser — that
 * is why the Studio previews with @remotion/player but exports through here.
 * See docs/RESEARCH.md §4 for why this is a web app rather than in-app export.
 *
 *   npm run render -- --surah=36 --ayah=1 --background=night --format=story
 *
 * For production, point this at Remotion Lambda instead so exports scale
 * without a server. The composition ids are the same.
 */
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function arg(name, fallback) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=').slice(1).join('=') : fallback;
}

const surah = Number(arg('surah', 1));
const ayah = Number(arg('ayah', 1));
const format = arg('format', 'story');
const background = arg('background', 'parchment');
const wordStyle = arg('style', 'simple');
const animation = arg('animation', 'rise');
const outPath = arg('out', path.join(ROOT, `out/ayah-${surah}-${ayah}-${format}.mp4`));

const surahs = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/surahs.json'), 'utf8'));
const ayat = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/ayat.json'), 'utf8'));

const row = ayat.find((a) => a[1] === surah && a[2] === ayah);
if (!row) throw new Error(`No such ayah: ${surah}:${ayah}`);
const meta = surahs.find((s) => s.id === surah);

const inputProps = {
  arabic: row[3],
  translation: row[4] ?? '',
  transliteration: row[5] ?? '',
  words: row[6] ?? [],
  reference: `${meta.name} ${surah}:${ayah}`,
  layers: ['arabic', 'translation'],
  wordStyle,
  animation,
  background,
  accent: '#B0842B',
  arabicSize: 74,
  watermark: 'sanad.app',
};

console.log(`Rendering ${inputProps.reference} …`);

const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src/remotion/index.ts') });
const composition = await selectComposition({
  serveUrl,
  id: `ayah-${format}`,
  inputProps,
});

fs.mkdirSync(path.dirname(outPath), { recursive: true });
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  outputLocation: outPath,
  inputProps,
  onProgress: ({ progress }) => {
    process.stdout.write(`\r${Math.round(progress * 100)}%`);
  },
});

console.log(`\n✅ ${outPath}`);
