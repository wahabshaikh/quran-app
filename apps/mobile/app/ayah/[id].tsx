/**
 * Ayah study — the "meaning" surface.
 *
 * One ayah, taken apart four ways: word by word, its grammar, its commentary,
 * and how its roots reach across the rest of the Qur'an. This is where the app
 * stops being a reader and starts being a teacher.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { AyahText } from '../../src/components/AyahText';
import { Card, Divider, Pressable, Row, Text } from '../../src/components/ui';
import { useTheme } from '../../src/theme/ThemeProvider';
import { radius, space } from '../../src/theme/tokens';
import { arabicFontStyle } from '../../src/theme/fonts';
import { useT } from '../../src/hooks/useT';
import { useSettings } from '../../src/store/settings';
import {
  getAyatByIds,
  getRootOccurrences,
  getSurah,
  getTajweedFor,
  getWords,
  countRoot,
} from '../../src/db/queries';
import type { AyahFull, TajweedSpan, Word } from '../../src/db/types';
import { describePos, describeFeatures } from '../../src/features/grammar';
import { getTafsirForSurah, isSurahCached } from '../../src/features/tafsir';

type Tab = 'words' | 'grammar' | 'tafsir';

export default function AyahStudyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ayahId = Number(id);
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t, locale } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { arabicSizeIndex, translationEdition, tafsirEdition, visibleTajweedRules } =
    useSettings();

  const [ayah, setAyah] = useState<AyahFull | null>(null);
  const [surahName, setSurahName] = useState('');
  const [words, setWords] = useState<Word[]>([]);
  const [spans, setSpans] = useState<TajweedSpan[]>([]);
  const [tab, setTab] = useState<Tab>('words');
  const [selected, setSelected] = useState<Word | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [rows, w] = await Promise.all([
        getAyatByIds(db, [ayahId], translationEdition),
        getWords(db, ayahId),
      ]);
      if (!alive) return;
      const a = rows[0] ?? null;
      setAyah(a);
      setWords(w);
      if (a) {
        const [taj, s] = await Promise.all([
          getTajweedFor(db, [a.id]),
          getSurah(db, a.surah, locale),
        ]);
        if (!alive) return;
        setSpans(taj.get(a.id) ?? []);
        setSurahName(s?.name ?? '');
      }
    })();
    return () => {
      alive = false;
    };
  }, [db, ayahId, translationEdition, locale]);

  if (!ayah) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'words', label: t('study.words') },
    { key: 'grammar', label: t('study.grammar') },
    { key: 'tafsir', label: t('study.tafsir') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: space.lg }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityLabel={t('common.back')} onPress={() => router.back()}>
            <Text variant="body" color="accent">
              {t('common.back')}
            </Text>
          </Pressable>
          <Text variant="headline">
            {surahName} {ayah.surah}:{ayah.ayah}
          </Text>
          <View style={{ minWidth: 44 }} />
        </Row>
      </View>

      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xxxl, gap: space.lg }}>
        {/* The ayah itself, always in view. */}
        <Card>
          <AyahText
            text={ayah.text}
            ayahNumber={ayah.ayah}
            spans={spans}
            visibleRules={visibleTajweedRules}
            sizeIndex={arabicSizeIndex}
          />
          {ayah.transliteration ? (
            <>
              <View style={{ height: space.md }} />
              <Text variant="callout" color="inkMuted" style={{ fontStyle: 'italic' }}>
                {ayah.transliteration}
              </Text>
            </>
          ) : null}
          {ayah.translation ? (
            <>
              <View style={{ height: space.md }} />
              <Text variant="callout">{ayah.translation}</Text>
            </>
          ) : null}
        </Card>

        {/* Tabs */}
        <Row style={{ gap: space.sm }}>
          {TABS.map(({ key, label }) => {
            const on = tab === key;
            return (
              <Pressable
                key={key}
                accessibilityLabel={label}
                accessibilityState={{ selected: on }}
                onPress={() => setTab(key)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: space.md,
                  borderRadius: radius.md,
                  backgroundColor: on ? c.accentSoft : c.surfaceAlt,
                }}
              >
                <Text variant="footnote" color={on ? 'accent' : 'inkMuted'}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </Row>

        {tab === 'words' && (
          <WordsTab
            words={words}
            selected={selected}
            onSelect={setSelected}
          />
        )}
        {tab === 'grammar' && <GrammarTab words={words} />}
        {tab === 'tafsir' && (
          <TafsirTab slug={tafsirEdition} surah={ayah.surah} ayah={ayah.ayah} />
        )}
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------------

function WordsTab({
  words,
  selected,
  onSelect,
}: {
  words: Word[];
  selected: Word | null;
  onSelect: (w: Word | null) => void;
}) {
  const { c } = useTheme();
  const { t } = useT();

  if (!words.length) {
    return (
      <Card>
        <Text variant="footnote" color="inkMuted">
          {t('word.noMorphology')}
        </Text>
      </Card>
    );
  }

  return (
    <View style={{ gap: space.md }}>
      <Text variant="footnote" color="inkMuted">
        {t('study.words.hint')}
      </Text>

      {/* RTL word grid — tap any word to inspect it. */}
      <View
        style={{
          flexDirection: 'row-reverse',
          flexWrap: 'wrap',
          gap: space.sm,
          justifyContent: 'flex-start',
        }}
      >
        {words.map((w) => {
          const on = selected?.id === w.id;
          return (
            <Pressable
              key={w.id}
              accessibilityLabel={w.text}
              accessibilityState={{ selected: on }}
              onPress={() => onSelect(on ? null : w)}
              style={{
                paddingHorizontal: space.md,
                paddingVertical: space.sm,
                borderRadius: radius.sm,
                backgroundColor: on ? c.accentSoft : c.surface,
                borderWidth: 1,
                borderColor: on ? c.accent : c.rule,
                minHeight: 0,
                alignItems: 'center',
              }}
            >
              <Text
                allowFontScaling={false}
                style={{ ...arabicFontStyle, fontSize: 24, lineHeight: 44, color: on ? c.accent : c.ink }}
              >
                {w.text}
              </Text>
              {w.gloss ? (
                <Text variant="caption" color="inkMuted" style={{ marginTop: -2, maxWidth: 96 }} center>
                  {w.gloss}
                </Text>
              ) : null}
              {w.root ? (
                <Text variant="caption" color="inkFaint" style={{ marginTop: 0, fontSize: 11 }}>
                  {w.root}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {selected && <WordDetail word={selected} />}
    </View>
  );
}

// ---------------------------------------------------------------------------

/**
 * A word's full entry: root, lemma, part of speech, and — the payoff of
 * shipping morphology — every other place that root appears in the Qur'an.
 */
function WordDetail({ word }: { word: Word }) {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const [count, setCount] = useState<number | null>(null);
  const [others, setOthers] = useState<
    { ayah_id: number; surah: number; ayah: number; text: string }[]
  >([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!word.root) {
        setCount(null);
        setOthers([]);
        return;
      }
      const [n, occ] = await Promise.all([
        countRoot(db, word.root),
        getRootOccurrences(db, word.root, 12),
      ]);
      if (!alive) return;
      setCount(n);
      setOthers(occ);
    })();
    return () => {
      alive = false;
    };
  }, [db, word]);

  return (
    <Card style={{ gap: space.md }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text
          allowFontScaling={false}
          style={{ ...arabicFontStyle, fontSize: 30, lineHeight: 56, color: c.ink }}
        >
          {word.text}
        </Text>
        {word.pos ? (
          <View
            style={{
              backgroundColor: c.surfaceAlt,
              borderRadius: radius.full,
              paddingHorizontal: space.md,
              paddingVertical: space.xs,
            }}
          >
            <Text variant="caption" color="inkMuted">
              {describePos(word.pos)}
            </Text>
          </View>
        ) : null}
      </Row>

      {word.gloss ? (
        <Text variant="callout" color="inkMuted">
          {word.gloss}
        </Text>
      ) : null}

      {word.root ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="caption" color="inkMuted">
            {t('word.root')}
          </Text>
          <Text allowFontScaling={false} style={{ ...arabicFontStyle, fontSize: 22, color: c.gold }}>
            {word.root}
          </Text>
        </Row>
      ) : null}

      {word.lemma ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="caption" color="inkMuted">
            {t('word.lemma')}
          </Text>
          <Text allowFontScaling={false} style={{ ...arabicFontStyle, fontSize: 22, color: c.ink }}>
            {word.lemma}
          </Text>
        </Row>
      ) : null}

      {word.features ? (
        <View>
          <Text variant="caption" color="inkMuted">
            {t('study.features')}
          </Text>
          <View style={{ height: space.xs }} />
          <Text variant="footnote">{describeFeatures(word.features)}</Text>
        </View>
      ) : null}

      {word.root && count !== null && (
        <>
          <Divider />
          <Text variant="caption" color="inkMuted">
            {t('study.rootAppears', { count })}
          </Text>
          <View style={{ gap: space.xs }}>
            {others.map((o) => (
              <Pressable
                key={o.ayah_id}
                accessibilityLabel={`${o.surah}:${o.ayah}`}
                onPress={() => router.push(`/ayah/${o.ayah_id}`)}
                style={{ paddingVertical: space.xs, minHeight: 0 }}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text variant="footnote" color="accent">
                    {o.surah}:{o.ayah}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    style={{ ...arabicFontStyle, fontSize: 18, color: c.ink }}
                  >
                    {o.text}
                  </Text>
                </Row>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------

function GrammarTab({ words }: { words: Word[] }) {
  const { c } = useTheme();
  const { t } = useT();
  const withGrammar = words.filter((w) => w.pos || w.root);

  if (!withGrammar.length) {
    return (
      <Card>
        <Text variant="footnote" color="inkMuted">
          {t('word.noMorphology')}
        </Text>
      </Card>
    );
  }

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {withGrammar.map((w, i) => (
        <View key={w.id}>
          {i > 0 && <Divider />}
          <View style={{ padding: space.lg, gap: space.xs }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="caption" color="inkMuted">
                {describePos(w.pos ?? '', w.features ?? '')}
              </Text>
              <Text
                allowFontScaling={false}
                style={{ ...arabicFontStyle, fontSize: 22, color: c.ink }}
              >
                {w.text}
              </Text>
            </Row>
            {w.features ? (
              <Text variant="footnote" color="inkMuted">
                {describeFeatures(w.features)}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </Card>
  );
}

// ---------------------------------------------------------------------------

function TafsirTab({ slug, surah, ayah }: { slug: string; surah: number; ayah: number }) {
  const { c } = useTheme();
  const { t } = useT();
  const [state, setState] = useState<
    { status: 'loading' } | { status: 'ready'; text: string } | { status: 'error'; message: string }
  >({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const map = await getTafsirForSurah(slug, surah);
      const text = map.get(ayah);
      setState(
        text
          ? { status: 'ready', text }
          : { status: 'error', message: t('study.tafsir.missing') }
      );
    } catch (e) {
      setState({ status: 'error', message: (e as Error).message });
    }
  }, [slug, surah, ayah, t]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.status === 'loading') {
    return (
      <Card>
        <Row style={{ gap: space.md }}>
          <ActivityIndicator color={c.accent} />
          <Text variant="footnote" color="inkMuted">
            {isSurahCached(slug, surah) ? t('common.loading') : t('study.tafsir.fetching')}
          </Text>
        </Row>
      </Card>
    );
  }

  if (state.status === 'error') {
    return (
      <Card style={{ gap: space.md }}>
        <Text variant="body">{state.message}</Text>
        <Text variant="footnote" color="inkMuted">
          {t('study.tafsir.offlineNote')}
        </Text>
        <Pressable accessibilityLabel={t('common.retry')} onPress={load}>
          <Text variant="body" color="accent">
            {t('common.retry')}
          </Text>
        </Pressable>
      </Card>
    );
  }

  return (
    <Card style={{ gap: space.sm }}>
      <Text variant="caption" color="gold">
        {slug}
      </Text>
      <Text variant="body" style={{ lineHeight: 26 }}>
        {state.text}
      </Text>
    </Card>
  );
}
