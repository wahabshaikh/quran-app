import React, { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { Button, Card, ProgressBar, Row, Text } from '../../src/components/ui';
import { ChainBadge } from '../../src/components/ChainBadge';
import { useTheme } from '../../src/theme/ThemeProvider';
import { space } from '../../src/theme/tokens';
import { useT } from '../../src/hooks/useT';
import { useSettings } from '../../src/store/settings';
import { getChain, type ChainState } from '../../src/db/userDb';
import { getTodayWird, type Wird } from '../../src/features/wird';
import { countDue } from '../../src/features/srs';
import { getSurah } from '../../src/db/queries';

export default function TodayScreen() {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t, locale } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const wirdSize = useSettings((s) => s.wirdSize);

  const [wird, setWird] = useState<Wird | null>(null);
  const [chain, setChain] = useState<ChainState | null>(null);
  const [due, setDue] = useState(0);
  const [surahName, setSurahName] = useState('');
  const [endSurahName, setEndSurahName] = useState('');

  // Refresh on focus rather than mount: the user comes back here after reading,
  // and stale progress on the home screen is the fastest way to feel broken.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const [w, ch, d] = await Promise.all([
          getTodayWird(db, wirdSize),
          getChain(),
          countDue(),
        ]);
        if (!alive) return;
        setWird(w);
        setChain(ch);
        setDue(d);
        const names = await Promise.all([
          getSurah(db, w.surah, locale),
          w.endSurah !== w.surah ? getSurah(db, w.endSurah, locale) : Promise.resolve(null),
        ]);
        if (!alive) return;
        setSurahName(names[0]?.name ?? '');
        setEndSurahName(names[1]?.name ?? names[0]?.name ?? '');
      })();
      return () => {
        alive = false;
      };
    }, [db, wirdSize, locale])
  );

  const openWird = () => {
    if (!wird) return;
    router.push(`/surah/${wird.surah}?ayah=${wird.fromAyah}`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + space.lg,
        paddingHorizontal: space.lg,
        paddingBottom: space.xxxl,
        gap: space.lg,
      }}
    >
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text variant="title">{t('today.greeting')}</Text>
        </View>
        <ChainBadge days={chain?.length ?? 0} active={chain?.activeToday ?? false} />
      </Row>

      {/* The one obvious action. */}
      <Card>
        <Text variant="caption" color="inkMuted" style={{ letterSpacing: 0.6 }}>
          {t('today.wird.label').toUpperCase()}
        </Text>
        <View style={{ height: space.sm }} />
        <Text variant="headline">
          {wird && wird.endSurah !== wird.surah
            ? t('today.wird.rangeCross', {
                fromSurah: surahName,
                fromAyah: wird.fromAyah,
                toSurah: endSurahName,
                toAyah: wird.toAyah,
              })
            : `${surahName}${wird ? ` ${wird.fromAyah}–${wird.toAyah}` : ''}`}
        </Text>
        <View style={{ height: space.md }} />
        <ProgressBar
          value={wird?.done ?? 0}
          total={wird?.total ?? 1}
          label={t('today.wird.label')}
        />
        <View style={{ height: space.sm }} />
        <Text variant="footnote" color="inkMuted">
          {wird?.complete
            ? t('today.wird.complete')
            : t('today.wird.progress', { done: wird?.done ?? 0, total: wird?.total ?? 0 })}
        </Text>
        <View style={{ height: space.lg }} />
        <Button
          label={wird?.complete ? t('today.wird.open') : t('common.continue')}
          onPress={openWird}
        />
      </Card>

      <Card onPress={() => router.push('/review')} accessibilityLabel={t('today.review.label')}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text variant="caption" color="inkMuted" style={{ letterSpacing: 0.6 }}>
              {t('today.review.label').toUpperCase()}
            </Text>
            <View style={{ height: space.xs }} />
            <Text variant="body">
              {due > 0 ? t('today.review.due', { count: due }) : t('today.review.none')}
            </Text>
          </View>
          {due > 0 && (
            <View
              style={{
                backgroundColor: c.accentSoft,
                borderRadius: 999,
                paddingHorizontal: space.md,
                paddingVertical: space.xs,
              }}
            >
              <Text variant="caption" color="accent">
                {due}
              </Text>
            </View>
          )}
        </Row>
      </Card>

      <Card onPress={() => router.push('/learn')} accessibilityLabel={t('today.lesson.label')}>
        <Text variant="caption" color="inkMuted" style={{ letterSpacing: 0.6 }}>
          {t('today.lesson.label').toUpperCase()}
        </Text>
        <View style={{ height: space.xs }} />
        <Text variant="body">{t('learn.subtitle')}</Text>
      </Card>
    </ScrollView>
  );
}
