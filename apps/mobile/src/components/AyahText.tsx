/**
 * Renders one ayah of Qur'anic Arabic, optionally coloured by tajweed rule.
 *
 * This is the most important component in the app and the only place Qur'anic
 * text is allowed to be rendered. Rules it must never break:
 *
 *  - The text is always RTL and always the mushaf font, regardless of UI locale.
 *    It is content, not interface.
 *  - Line height is 2x the font size. Uthmani diacritics need the vertical room.
 *  - Tajweed spans are character ranges into `text`; they are computed against
 *    this exact string at build time, so they cannot drift (see docs/DATA.md).
 *  - Colour is never the only signal — every span is tappable and reveals the
 *    rule's name and explanation. When `showLabels` is on, a short abbreviation
 *    also sits above each coloured span (colourblind / learning aid).
 */
import React, { useMemo } from 'react';
import { Text as RNText, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import {
  ARABIC_LINE_HEIGHT_RATIO,
  ARABIC_SIZES,
  TAJWEED_COLORS,
  type TajweedRule,
} from '../theme/tokens';
import type { TajweedSpan } from '../db/types';
import { ARABIC_FONT, arabicFontStyle } from '../theme/fonts';

/**
 * Traditional end-of-ayah marker with the number inside.
 *
 * U+06DD (۝ ARABIC END OF AYAH) is the correct character, but it only exists in
 * mushaf faces — system Arabic fonts render it as a tofu box. So it is used only
 * once the licensed font is present, and we fall back to ornate parentheses,
 * which have far wider coverage and still read as Qur'anic.
 */
export function ayahMarker(n: number): string {
  const arabicIndic = String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  return ARABIC_FONT ? `۝${arabicIndic}` : `﴿${arabicIndic}﴾`;
}

/** Short abbreviations shown above coloured spans when tajweedLabels is on. */
export const TAJWEED_ABBREV: Partial<Record<TajweedRule, string>> = {
  ghunnah: 'gh',
  idghaam_ghunnah: 'idg+',
  idghaam_no_ghunnah: 'idg',
  idghaam_shafawi: 'idgᵐ',
  ikhfa: 'ikh',
  ikhfa_shafawi: 'ikhᵐ',
  iqlab: 'iql',
  qalqalah: 'qlq',
  madd_2: 'md2',
  madd_6: 'md6',
  madd_muttasil: 'mdᵐ',
  madd_munfasil: 'mdⁿ',
  hamzat_wasl: 'hw',
  lam_shamsiyyah: 'lš',
};

type Segment = {
  text: string;
  rule: TajweedRule | null;
  start: number;
};

/**
 * Flatten possibly-overlapping spans into a non-overlapping sequence.
 *
 * Spans can overlap (a madd inside an idgham, say). Rendering nested colours is
 * illegible, so the span that starts later wins for the overlapping region —
 * the more specific rule is almost always the narrower, later one.
 */
export function segmentAyah(
  text: string,
  spans: TajweedSpan[],
  visible: Set<string>
): Segment[] {
  const chars = [...text];
  const ruleAt = new Array<TajweedRule | null>(chars.length).fill(null);

  for (const s of spans) {
    if (!visible.has(s.rule)) continue;
    if (!(s.rule in TAJWEED_COLORS)) continue;
    for (let i = Math.max(0, s.start); i < Math.min(chars.length, s.end); i++) {
      ruleAt[i] = s.rule as TajweedRule;
    }
  }

  const out: Segment[] = [];
  let i = 0;
  while (i < chars.length) {
    const rule = ruleAt[i];
    let j = i;
    while (j < chars.length && ruleAt[j] === rule) j++;
    out.push({ text: chars.slice(i, j).join(''), rule, start: i });
    i = j;
  }
  return out;
}

export type AyahTextProps = {
  text: string;
  ayahNumber?: number;
  spans?: TajweedSpan[];
  visibleRules?: string[];
  sizeIndex?: number;
  /** Called when the reader taps a coloured span. */
  onRulePress?: (rule: TajweedRule) => void;
  /** Highlight for recitation follow-along or memorisation blanking. */
  dimmed?: boolean;
  selectable?: boolean;
  /**
   * 'rule'    — colour each span by its tajweed rule (the reader).
   * 'neutral' — mark spans without revealing which rule they are, so a quiz can
   *             point at letters without giving the answer away.
   */
  highlightMode?: 'rule' | 'neutral';
  /** Colourblind / learning aid: show a rule abbreviation above each span. */
  showLabels?: boolean;
};

export function AyahText({
  text,
  ayahNumber,
  spans = [],
  visibleRules = [],
  sizeIndex = 2,
  onRulePress,
  dimmed = false,
  selectable = true,
  highlightMode = 'rule',
  showLabels = false,
}: AyahTextProps) {
  const { c, scheme } = useTheme();
  const fontSize = ARABIC_SIZES[Math.min(sizeIndex, ARABIC_SIZES.length - 1)];
  const lineHeight = fontSize * ARABIC_LINE_HEIGHT_RATIO;

  const visible = useMemo(() => new Set(visibleRules), [visibleRules]);
  const segments = useMemo(
    () => (visible.size ? segmentAyah(text, spans, visible) : [{ text, rule: null, start: 0 }]),
    [text, spans, visible]
  );

  const labelled = showLabels && highlightMode === 'rule';

  return (
    <View
      accessible
      accessibilityRole="text"
      // Ensures VoiceOver switches to an Arabic voice rather than reading the
      // letters as mangled Latin.
      accessibilityLanguage="ar"
      accessibilityLabel={text}
    >
      {labelled ? (
        <View
          style={{
            flexDirection: 'row-reverse',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'flex-start',
          }}
        >
          {segments.map((seg, idx) => {
            const abbr = seg.rule ? TAJWEED_ABBREV[seg.rule] : null;
            const color = seg.rule
              ? dimmed
                ? c.inkFaint
                : TAJWEED_COLORS[seg.rule][scheme]
              : dimmed
                ? c.inkFaint
                : c.ink;
            return (
              <View key={idx} style={{ alignItems: 'center', maxWidth: '100%' }}>
                {abbr ? (
                  <RNText
                    allowFontScaling={false}
                    style={{ fontSize: 9, lineHeight: 11, color: c.inkMuted, letterSpacing: 0.2 }}
                  >
                    {abbr}
                  </RNText>
                ) : (
                  <View style={{ height: 11 }} />
                )}
                <RNText
                  selectable={selectable}
                  allowFontScaling={false}
                  suppressHighlighting
                  onPress={
                    seg.rule && onRulePress ? () => onRulePress(seg.rule!) : undefined
                  }
                  style={{
                    ...arabicFontStyle,
                    fontSize,
                    lineHeight,
                    color,
                    textAlign: 'right',
                    writingDirection: 'rtl',
                  }}
                >
                  {seg.text}
                </RNText>
              </View>
            );
          })}
          {ayahNumber !== undefined && (
            <RNText
              allowFontScaling={false}
              style={{
                ...arabicFontStyle,
                fontSize,
                lineHeight,
                color: c.gold,
                writingDirection: 'rtl',
              }}
            >
              {` ${ayahMarker(ayahNumber)} `}
            </RNText>
          )}
        </View>
      ) : (
        <RNText
          selectable={selectable}
          // Arabic size is a user setting of its own, so it must not also be
          // scaled by system Dynamic Type — that would double-apply.
          allowFontScaling={false}
          style={{
            ...arabicFontStyle,
            fontSize,
            lineHeight,
            color: dimmed ? c.inkFaint : c.ink,
            textAlign: 'right',
            writingDirection: 'rtl',
          }}
        >
          {segments.map((seg, idx) =>
            seg.rule ? (
              <RNText
                key={idx}
                suppressHighlighting
                onPress={onRulePress ? () => onRulePress(seg.rule!) : undefined}
                style={
                  highlightMode === 'neutral'
                    ? // A tinted band, not an underline: underlines collide with
                      // Arabic descenders and vanish under the tashkeel.
                      { color: dimmed ? c.inkFaint : c.ink, backgroundColor: c.goldSoft }
                    : { color: dimmed ? c.inkFaint : TAJWEED_COLORS[seg.rule][scheme] }
                }
              >
                {seg.text}
              </RNText>
            ) : (
              <RNText key={idx}>{seg.text}</RNText>
            )
          )}
          {ayahNumber !== undefined && (
            <RNText style={{ color: c.gold }}>{` ${ayahMarker(ayahNumber)} `}</RNText>
          )}
        </RNText>
      )}
    </View>
  );
}
