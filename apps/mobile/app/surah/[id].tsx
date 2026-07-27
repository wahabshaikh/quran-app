import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { AyahText } from '../../src/components/AyahText';
import { ReaderSettingsSheet } from '../../src/components/ReaderSettingsSheet';
import { RuleSheet } from '../../src/components/RuleSheet';
import { AyahActionsSheet } from '../../src/components/AyahActionsSheet';
import { Divider, Pressable, Row, Text } from '../../src/components/ui';
import { useTheme } from '../../src/theme/ThemeProvider';
import { space } from '../../src/theme/tokens';
import type { TajweedRule } from '../../src/theme/tokens';
import { useT } from '../../src/hooks/useT';
import { useSettings } from '../../src/store/settings';
import { getSurah, getSurahAyat, getTajweedFor } from '../../src/db/queries';
import type { AyahFull, SurahWithName, TajweedSpan } from '../../src/db/types';
import { recordAyahRead } from '../../src/db/userDb';
import { setWirdCursor } from '../../src/features/wird';
import { useRecitation } from '../../src/features/useRecitation';
import { arabicFontStyle } from '../../src/theme/fonts';

export default function ReaderScreen() {
  const { id, ayah: ayahParam } = useLocalSearchParams<{ id: string; ayah?: string }>();
  const surahId = Number(id);
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t, locale } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlashListRef<AyahFull>>(null);

  const {
    arabicSizeIndex,
    showTranslation,
    showTransliteration,
    showTajweed,
    tajweedLabels,
    visibleTajweedRules,
    translationEdition,
    reciterId,
  } = useSettings();

  const [surah, setSurah] = useState<SurahWithName | null>(null);
  const [ayat, setAyat] = useState<AyahFull[]>([]);
  const [tajweed, setTajweed] = useState<Map<number, TajweedSpan[]>>(new Map());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeRule, setActiveRule] = useState<TajweedRule | null>(null);
  const [activeAyah, setActiveAyah] = useState<AyahFull | null>(null);

  const recitation = useRecitation(db, surahId, surah?.ayah_count ?? ayat.length, reciterId);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [s, rows] = await Promise.all([
        getSurah(db, surahId, locale),
        getSurahAyat(db, surahId, translationEdition),
      ]);
      if (!alive) return;
      setSurah(s);
      setAyat(rows);
      const spans = await getTajweedFor(db, rows.map((r) => r.id));
      if (alive) setTajweed(spans);
    })();
    return () => {
      alive = false;
    };
  }, [db, surahId, locale, translationEdition]);

  // Jump to a specific ayah when arriving from the wird or a deep link.
  useEffect(() => {
    if (!ayahParam || !ayat.length) return;
    const idx = ayat.findIndex((a) => a.ayah === Number(ayahParam));
    if (idx > 0) {
      // Defer so FlashList has measured.
      const h = setTimeout(() => listRef.current?.scrollToIndex({ index: idx, animated: false }), 60);
      return () => clearTimeout(h);
    }
  }, [ayahParam, ayat]);

  const rules = useMemo(
    () => (showTajweed ? visibleTajweedRules : []),
    [showTajweed, visibleTajweedRules]
  );

  /**
   * Mark ayat read as they scroll past. This is what feeds the wird and the
   * chain, so it must reflect genuine reading — we only count an ayah once the
   * user has actually scrolled it into view.
   */
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { item?: AyahFull }[] }) => {
      for (const v of viewableItems) {
        if (v.item) {
          recordAyahRead(v.item.id).catch(() => {});
          setWirdCursor(v.item.id + 1).catch(() => {});
        }
      }
    }
  ).current;

  const showBismillah = surahId !== 1 && surahId !== 9;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + space.sm,
          paddingHorizontal: space.lg,
          paddingBottom: space.md,
          backgroundColor: c.bg,
        }}
      >
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable
            accessibilityLabel={t('common.back')}
            onPress={() => router.back()}
            style={{ minWidth: 44 }}
          >
            <Text variant="body" color="accent">
              {t('common.back')}
            </Text>
          </Pressable>

          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text variant="headline" numberOfLines={1}>
              {surah?.name ?? ''}
            </Text>
            {surah?.meaning ? (
              <Text variant="caption" color="inkMuted" numberOfLines={1}>
                {surah.meaning}
              </Text>
            ) : null}
          </View>

          <Row style={{ gap: space.md }}>
            <Pressable
              accessibilityLabel={recitation.isPlaying ? t('audio.pause') : t('audio.play')}
              onPress={() =>
                recitation.isPlaying ? recitation.stop() : recitation.playAyah(recitation.current ?? 1)
              }
              style={{ minWidth: 44, alignItems: 'flex-end' }}
            >
              <Text variant="body" color="accent">
                {recitation.isPlaying ? '❚❚' : '▶'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel={t('reader.settings')}
              onPress={() => setSettingsOpen(true)}
              style={{ minWidth: 44, alignItems: 'flex-end' }}
            >
              <Text variant="body" color="accent">
                Aa
              </Text>
            </Pressable>
          </Row>
        </Row>
      </View>
      <Divider />

      <FlashList
        ref={listRef}
        data={ayat}
        keyExtractor={(a) => String(a.id)}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 70, minimumViewTime: 800 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.xxxl }}
        ListHeaderComponent={
          showBismillah ? (
            <View style={{ paddingVertical: space.xl, paddingHorizontal: space.lg }}>
              <Text
                allowFontScaling={false}
                center
                style={{
                  ...arabicFontStyle,
                  fontSize: 26,
                  lineHeight: 52,
                  color: c.gold,
                  writingDirection: 'rtl',
                }}
              >
                بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityLabel={`${t('word.title')} ${item.surah}:${item.ayah}`}
            haptic={false}
            onPress={() => recitation.toggle(item.ayah)}
            onLongPress={() => setActiveAyah(item)}
            style={{
              paddingHorizontal: space.lg,
              paddingVertical: space.lg,
              minHeight: 0,
              backgroundColor:
                recitation.current === item.ayah ? c.accentSoft : 'transparent',
            }}
          >
            <AyahText
              text={item.text}
              ayahNumber={item.ayah}
              spans={tajweed.get(item.id) ?? []}
              visibleRules={rules}
              sizeIndex={arabicSizeIndex}
              onRulePress={setActiveRule}
              showLabels={tajweedLabels}
            />

            {showTransliteration && item.transliteration ? (
              <>
                <View style={{ height: space.md }} />
                <Text variant="callout" color="inkMuted" style={{ fontStyle: 'italic' }}>
                  {item.transliteration}
                </Text>
              </>
            ) : null}

            {showTranslation && item.translation ? (
              <>
                <View style={{ height: space.md }} />
                <Text variant="callout" color="inkMuted">
                  {item.translation}
                </Text>
              </>
            ) : null}

            <View style={{ height: space.lg }} />
            <Divider />
          </Pressable>
        )}
      />

      <Modal visible={settingsOpen} animationType="slide" transparent onRequestClose={() => setSettingsOpen(false)}>
        <ReaderSettingsSheet onClose={() => setSettingsOpen(false)} />
      </Modal>

      <Modal visible={!!activeRule} animationType="slide" transparent onRequestClose={() => setActiveRule(null)}>
        {activeRule && <RuleSheet rule={activeRule} onClose={() => setActiveRule(null)} />}
      </Modal>

      <Modal visible={!!activeAyah} animationType="slide" transparent onRequestClose={() => setActiveAyah(null)}>
        {activeAyah && (
          <AyahActionsSheet
            ayah={activeAyah}
            surahName={surah?.name ?? ''}
            onClose={() => setActiveAyah(null)}
          />
        )}
      </Modal>
    </View>
  );
}
