/**
 * Sources & licences — required attribution for every bundled and optional
 * data source. The NVIDIA tilawa base model is CC-BY-4.0; attribution is
 * mandatory once recitation ships.
 */
import React from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Card, Divider, Pressable, Text } from '../src/components/ui';
import { useTheme } from '../src/theme/ThemeProvider';
import { space } from '../src/theme/tokens';
import { useT } from '../src/hooks/useT';
import { BRAND } from '../src/brand/brand';

type Source = {
  title: string;
  body: string;
  url?: string;
  licence: string;
};

const SOURCES: Source[] = [
  {
    title: 'Uthmani Qur’an text',
    body: 'King Fahd Complex / Tanzil, via fawazahmed0/quran-api (ara-quranuthmanihaf).',
    url: 'https://github.com/fawazahmed0/quran-api',
    licence: 'King Fahd Complex / Tanzil terms',
  },
  {
    title: 'Translations catalogue',
    body: '492 editions across 98 languages from fawazahmed0/quran-api. The bundled default is Abdullah Yusuf Ali (1934, public domain) as a placeholder pending a modern permissioned edition.',
    url: 'https://github.com/fawazahmed0/quran-api',
    licence: 'Per-edition',
  },
  {
    title: 'Word morphology & English gloss',
    body: 'Morphology derived from mustafa0x/quran-morphology (Quranic Arabic Corpus lineage — licence audit outstanding). Word-by-word English gloss from NoorBayan/Quranic (MIT).',
    url: 'https://github.com/NoorBayan/Quranic',
    licence: 'MIT (gloss) · corpus licence TBD (morphology)',
  },
  {
    title: 'Surah metadata',
    body: 'Localised surah names from quran-json.',
    url: 'https://www.npmjs.com/package/quran-json',
    licence: 'MIT',
  },
  {
    title: 'Tajweed colouring',
    body: 'Computed in-app against the exact Uthmani text we ship (not imported offsets). Rules marked “review” stay hidden until scholarly sign-off.',
    licence: 'Original computation',
  },
  {
    title: 'Tafsir catalogue',
    body: '122 tafsirs across 34 languages from spa5k/tafsir_api. Texts download on demand and cache on device.',
    url: 'https://github.com/spa5k/tafsir_api',
    licence: 'Per-edition upstream',
  },
  {
    title: 'Recitation audio',
    body: 'EveryAyah.com — streamed and optionally downloaded per surah. Nothing is bundled.',
    url: 'https://everyayah.com',
    licence: 'EveryAyah terms',
  },
  {
    title: 'Arabic typeface',
    body: 'Amiri Quran by Khaled Hosny / The Amiri Project (interim). Preferred face is KFGQPC Uthmanic Script HAFS from King Fahd Complex (free for commercial use with attribution) once the official file is obtained.',
    url: 'https://github.com/aliftype/amiri',
    licence: 'OFL (Amiri) · KFGQPC free redistribution with attribution',
  },
  {
    title: 'On-device recitation model (v2)',
    body: 'tilawa / yazinsai — identifies which verse was recited. The NVIDIA NeMo base model is CC-BY-4.0; attribution is required when this feature ships. It does not grade tajweed.',
    url: 'https://github.com/yazinsai/tilawa',
    licence: 'MIT SDK · CC-BY-4.0 model weights',
  },
];

export default function SourcesScreen() {
  const { c } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View
        style={{
          paddingTop: insets.top + space.sm,
          paddingHorizontal: space.lg,
          paddingBottom: space.md,
        }}
      >
        <Pressable accessibilityLabel={t('common.back')} onPress={() => router.back()}>
          <Text variant="body" color="accent">
            {t('common.back')}
          </Text>
        </Pressable>
        <View style={{ height: space.md }} />
        <Text variant="title">{t('you.sources')}</Text>
        <View style={{ height: space.sm }} />
        <Text variant="footnote" color="inkMuted">
          {t('sources.intro')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: space.lg,
          paddingBottom: insets.bottom + space.xxxl,
          gap: space.md,
        }}
      >
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {SOURCES.map((s, i) => (
            <View key={s.title}>
              {i > 0 && <Divider />}
              <View style={{ padding: space.lg, gap: space.xs }}>
                <Text variant="headline">{s.title}</Text>
                <Text variant="footnote" color="inkMuted">
                  {s.body}
                </Text>
                <Text variant="caption" color="gold">
                  {s.licence}
                </Text>
                {s.url ? (
                  <Pressable
                    accessibilityLabel={s.url}
                    onPress={() => Linking.openURL(s.url!).catch(() => {})}
                    style={{ minHeight: 0, paddingVertical: space.xs }}
                  >
                    <Text variant="footnote" color="accent">
                      {s.url.replace(/^https?:\/\//, '')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </Card>

        <Text variant="caption" color="inkFaint" center>
          {BRAND.name} · {BRAND.supportEmail}
        </Text>
      </ScrollView>
    </View>
  );
}
