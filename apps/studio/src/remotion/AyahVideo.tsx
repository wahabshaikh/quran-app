import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BACKGROUNDS, type BackgroundId } from './backgrounds';

export type Layer = 'arabic' | 'transliteration' | 'translation';
export type WordStyle = 'simple' | 'wbw';
export type Animation = 'fade' | 'rise' | 'reveal' | 'still';

export type AyahVideoProps = {
  arabic: string;
  transliteration: string;
  translation: string;
  words: string[];
  reference: string;
  layers: Layer[];
  wordStyle: WordStyle;
  animation: Animation;
  background: BackgroundId;
  accent: string;
  arabicSize: number;
  watermark: string;
};

export const DEFAULT_PROPS: AyahVideoProps = {
  arabic: 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ',
  transliteration: 'Bismi Allahi alrrahmani alrraheemi',
  translation: 'In the name of Allah, the Most Gracious, the Most Merciful.',
  words: ['بِسۡمِ', 'ٱللَّهِ', 'ٱلرَّحۡمَٰنِ', 'ٱلرَّحِيمِ'],
  reference: 'Al-Fatihah 1:1',
  layers: ['arabic', 'translation'],
  wordStyle: 'simple',
  animation: 'rise',
  background: 'parchment',
  accent: '#B0842B',
  arabicSize: 74,
  watermark: 'sanad.app',
};

/** Frames each word holds the highlight in word-by-word mode. */
const WORD_HOLD = 26;

function useEntrance(delayFrames: number, animation: Animation) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (animation === 'still') return { opacity: 1, translateY: 0, scale: 1 };

  const local = frame - delayFrames;
  const s = spring({ frame: local, fps, config: { damping: 200 }, durationInFrames: 30 });
  const opacity = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (animation === 'fade') return { opacity, translateY: 0, scale: 1 };
  if (animation === 'reveal') return { opacity, translateY: 0, scale: 0.96 + s * 0.04 };
  return { opacity, translateY: (1 - s) * 28, scale: 1 };
}

/**
 * Word-by-word mode: each word lights up in turn, right to left, then all
 * remain lit. This is the style that performs on social — it makes the viewer
 * follow the Arabic rather than skim past it.
 */
function ArabicWordByWord({
  words,
  size,
  accent,
  ink,
  startFrame,
}: {
  words: string[];
  size: number;
  accent: string;
  ink: string;
  startFrame: number;
}) {
  const frame = useCurrentFrame();
  const active = Math.floor((frame - startFrame) / WORD_HOLD);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row-reverse',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: `${size * 0.28}px`,
        direction: 'rtl',
      }}
    >
      {words.map((w, i) => {
        const lit = i <= active;
        return (
          <span
            key={i}
            style={{
              fontSize: size,
              lineHeight: 1.9,
              color: lit ? accent : ink,
              opacity: lit ? 1 : 0.32,
              transition: 'none',
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
}

export const AyahVideo: React.FC<AyahVideoProps> = ({
  arabic,
  transliteration,
  translation,
  words,
  reference,
  layers,
  wordStyle,
  animation,
  background,
  accent,
  arabicSize,
  watermark,
}) => {
  const bg = BACKGROUNDS[background] ?? BACKGROUNDS.parchment;
  const show = (l: Layer) => layers.includes(l);

  const arabicIn = useEntrance(0, animation);
  const translitIn = useEntrance(12, animation);
  const translationIn = useEntrance(22, animation);

  return (
    <AbsoluteFill style={{ background: bg.css, fontFamily: 'Georgia, serif' }}>
      {bg.overlay && <AbsoluteFill style={{ background: bg.overlay }} />}

      <AbsoluteFill
        style={{
          padding: '9%',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 44,
          textAlign: 'center',
        }}
      >
        {show('arabic') &&
          (wordStyle === 'wbw' ? (
            <div style={{ opacity: arabicIn.opacity, width: '100%' }}>
              <ArabicWordByWord
                words={words.length ? words : [arabic]}
                size={arabicSize}
                accent={accent}
                ink={bg.ink}
                startFrame={0}
              />
            </div>
          ) : (
            <div
              style={{
                fontSize: arabicSize,
                lineHeight: 1.95,
                color: bg.ink,
                direction: 'rtl',
                opacity: arabicIn.opacity,
                transform: `translateY(${arabicIn.translateY}px) scale(${arabicIn.scale})`,
              }}
            >
              {arabic}
            </div>
          ))}

        {show('transliteration') && transliteration && (
          <div
            style={{
              fontSize: arabicSize * 0.36,
              lineHeight: 1.5,
              color: bg.muted,
              fontStyle: 'italic',
              maxWidth: '88%',
              opacity: translitIn.opacity,
              transform: `translateY(${translitIn.translateY}px)`,
            }}
          >
            {transliteration}
          </div>
        )}

        {show('translation') && translation && (
          <div
            style={{
              fontSize: arabicSize * 0.42,
              lineHeight: 1.55,
              color: bg.ink,
              maxWidth: '88%',
              opacity: translationIn.opacity,
              transform: `translateY(${translationIn.translateY}px)`,
            }}
          >
            {translation}
          </div>
        )}

        <div
          style={{
            marginTop: 12,
            fontSize: arabicSize * 0.3,
            color: accent,
            letterSpacing: 2,
            opacity: translationIn.opacity,
          }}
        >
          {reference}
        </div>
      </AbsoluteFill>

      {/* Watermark. Always present — this is the growth loop. */}
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingBottom: '4%',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontSize: 26,
            letterSpacing: 3,
            color: bg.muted,
            opacity: 0.75,
            textTransform: 'lowercase',
          }}
        >
          {watermark}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
