import React, { useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { Pressable, Row, Text } from '../../src/components/ui';
import { useTheme } from '../../src/theme/ThemeProvider';
import { radius, space } from '../../src/theme/tokens';
import { useT } from '../../src/hooks/useT';
import { listSurahs } from '../../src/db/queries';
import type { SurahWithName } from '../../src/db/types';
import { arabicFontStyle } from '../../src/theme/fonts';

export default function ReadScreen() {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t, locale, rtl } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [surahs, setSurahs] = useState<SurahWithName[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    listSurahs(db, locale).then(setSurahs);
  }, [db, locale]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.name_translit.toLowerCase().includes(q) ||
        s.name_ar.includes(q) ||
        String(s.id) === q
    );
  }, [surahs, query]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm }}>
      <View style={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.md }}>
        <Text variant="display">{t('read.title')}</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('read.searchPlaceholder')}
          placeholderTextColor={c.inkFaint}
          accessibilityLabel={t('common.search')}
          style={{
            backgroundColor: c.surfaceAlt,
            borderRadius: radius.md,
            paddingHorizontal: space.lg,
            paddingVertical: space.md,
            fontSize: 17,
            color: c.ink,
            textAlign: rtl ? 'right' : 'left',
          }}
        />
      </View>

      <FlashList
        data={filtered}
        keyExtractor={(s) => String(s.id)}
        contentContainerStyle={{ paddingBottom: space.xxxl }}
        renderItem={({ item }) => (
          <Pressable
            accessibilityLabel={`${item.name}, ${t('read.surah.ayat', { count: item.ayah_count })}`}
            onPress={() => router.push(`/surah/${item.id}`)}
            style={{ paddingHorizontal: space.lg, paddingVertical: space.md }}
          >
            <Row>
              {/* Ayah-marker rosette holding the surah number. */}
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: radius.sm,
                  backgroundColor: c.surfaceAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text variant="footnote" color="gold" style={{ fontWeight: '700' }}>
                  {item.id}
                </Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text variant="headline">{item.name}</Text>
                <Text variant="footnote" color="inkMuted">
                  {t(
                    item.revelation_place === 'makkah'
                      ? 'read.revelation.makkah'
                      : 'read.revelation.madinah'
                  )}
                  {' · '}
                  {t('read.surah.ayat', { count: item.ayah_count })}
                </Text>
              </View>

              <Text
                allowFontScaling={false}
                style={{
                  ...arabicFontStyle,
                  fontSize: 22,
                  color: c.ink,
                  writingDirection: 'rtl',
                }}
              >
                {item.name_ar}
              </Text>
            </Row>
          </Pressable>
        )}
      />
    </View>
  );
}
