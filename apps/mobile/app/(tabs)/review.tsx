import React, { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { AyahText } from '../../src/components/AyahText';
import { Button, Card, Pressable, ProgressBar, Row, Text } from '../../src/components/ui';
import { useTheme } from '../../src/theme/ThemeProvider';
import { radius, space } from '../../src/theme/tokens';
import { useT } from '../../src/hooks/useT';
import { useSettings } from '../../src/store/settings';
import { getAyatByIds } from '../../src/db/queries';
import type { AyahFull } from '../../src/db/types';
import { countMemorising, getDueCards, gradeCard, type Grade } from '../../src/features/srs';

const GRADES: { grade: Grade; key: 'review.again' | 'review.hard' | 'review.good' | 'review.easy' }[] = [
  { grade: 'again', key: 'review.again' },
  { grade: 'hard', key: 'review.hard' },
  { grade: 'good', key: 'review.good' },
  { grade: 'easy', key: 'review.easy' },
];

export default function ReviewScreen() {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { arabicSizeIndex, translationEdition } = useSettings();

  const [queue, setQueue] = useState<AyahFull[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [total, setTotal] = useState(0);
  const [memorising, setMemorising] = useState(0);

  const load = useCallback(async () => {
    const cards = await getDueCards();
    const ayat = await getAyatByIds(db, cards.map((x) => x.ayah_id), translationEdition);
    setQueue(ayat);
    setTotal(ayat.length);
    setIndex(0);
    setRevealed(false);
    setMemorising(await countMemorising());
  }, [db, translationEdition]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const current = queue[index];

  const answer = async (grade: Grade) => {
    if (!current) return;
    await gradeCard(current.id, grade);
    setRevealed(false);
    setIndex((i) => i + 1);
  };

  // ------------------------------------------------------------- empty state
  if (!current) {
    const finished = total > 0;
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.bg }}
        contentContainerStyle={{
          paddingTop: insets.top + space.lg,
          paddingHorizontal: space.lg,
          gap: space.lg,
        }}
      >
        <Text variant="display">{t('review.title')}</Text>
        <Text variant="callout" color="inkMuted">
          {t('review.subtitle')}
        </Text>
        <Card>
          <Text variant="headline">
            {finished ? t('review.finished.title') : t('review.empty.title')}
          </Text>
          <View style={{ height: space.sm }} />
          <Text variant="body" color="inkMuted">
            {finished ? t('review.finished.body') : t('review.empty.body')}
          </Text>
        </Card>
        {memorising > 0 && (
          <Text variant="footnote" color="inkFaint">
            {t('review.deckSize', { count: memorising })}
          </Text>
        )}
      </ScrollView>
    );
  }

  // ----------------------------------------------------------------- review
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.lg }}>
      <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="headline">{t('review.title')}</Text>
          <Text variant="footnote" color="inkMuted">
            {t('common.of', { current: index + 1, total })}
          </Text>
        </Row>
        <ProgressBar value={index} total={total} label={t('review.title')} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <Card>
          <Text variant="caption" color="gold">
            {current.surah}:{current.ayah}
          </Text>
          <View style={{ height: space.md }} />

          {revealed ? (
            <>
              <AyahText text={current.text} ayahNumber={current.ayah} sizeIndex={arabicSizeIndex} />
              {current.translation ? (
                <>
                  <View style={{ height: space.md }} />
                  <Text variant="callout" color="inkMuted">
                    {current.translation}
                  </Text>
                </>
              ) : null}
            </>
          ) : (
            <>
              {/* Prompt with the translation only: recall the Arabic from meaning. */}
              <Text variant="callout" color="inkMuted">
                {current.translation ?? ''}
              </Text>
              <View style={{ height: space.lg }} />
              <Button label={t('review.reveal')} variant="secondary" onPress={() => setRevealed(true)} />
            </>
          )}
        </Card>
      </ScrollView>

      {revealed && (
        <View style={{ padding: space.lg, paddingBottom: insets.bottom + space.lg, gap: space.sm }}>
          <Text variant="footnote" color="inkMuted" center>
            {t('review.howWasIt')}
          </Text>
          <Row style={{ gap: space.sm }}>
            {GRADES.map(({ grade, key }) => (
              <Pressable
                key={grade}
                accessibilityLabel={t(key)}
                onPress={() => answer(grade)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: space.md,
                  borderRadius: radius.md,
                  backgroundColor: c.surfaceAlt,
                }}
              >
                <Text variant="footnote">{t(key)}</Text>
              </Pressable>
            ))}
          </Row>
        </View>
      )}
    </View>
  );
}
