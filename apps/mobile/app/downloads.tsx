/**
 * Downloads — translations, reciters, tafsirs.
 *
 * Content DB is read-only; downloaded translations live in the user DB.
 * Reciter audio and tafsir text use the filesystem caches in features/*.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, Divider, Pressable, Row, Text } from '../src/components/ui';
import { useTheme } from '../src/theme/ThemeProvider';
import { radius, space } from '../src/theme/tokens';
import { useT } from '../src/hooks/useT';
import { useSettings } from '../src/store/settings';
import { listAllEditions, getSurah } from '../src/db/queries';
import type { Edition } from '../src/db/types';
import {
  downloadTranslation,
  listInstalledTranslations,
  removeTranslation,
} from '../src/features/translations';
import {
  downloadSurah,
  isSurahDownloaded,
  listReciters,
  reciterDiskUsage,
  removeSurahAudio,
  type Reciter,
} from '../src/features/audio';
import {
  cachedSurahCount,
  listTafsirLanguages,
  listTafsirs,
  removeTafsir,
  type TafsirEdition,
} from '../src/features/tafsir';

type Section = 'translations' | 'reciters' | 'tafsirs';

export default function DownloadsScreen() {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t, locale } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const s = useSettings();
  const [section, setSection] = useState<Section>('translations');

  const tabs: { key: Section; label: string }[] = [
    { key: 'translations', label: t('downloads.translations') },
    { key: 'reciters', label: t('downloads.reciters') },
    { key: 'tafsirs', label: t('downloads.tafsirs') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View
        style={{
          paddingTop: insets.top + space.sm,
          paddingHorizontal: space.lg,
          paddingBottom: space.md,
          gap: space.md,
        }}
      >
        <Pressable accessibilityLabel={t('common.back')} onPress={() => router.back()}>
          <Text variant="body" color="accent">
            {t('common.back')}
          </Text>
        </Pressable>
        <Text variant="title">{t('you.downloads')}</Text>
        <Text variant="footnote" color="inkMuted">
          {t('you.downloads.body')}
        </Text>
        <Row style={{ gap: space.sm }}>
          {tabs.map(({ key, label }) => {
            const on = section === key;
            return (
              <Pressable
                key={key}
                accessibilityLabel={label}
                accessibilityState={{ selected: on }}
                onPress={() => setSection(key)}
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
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: space.lg,
          paddingBottom: insets.bottom + space.xxxl,
          gap: space.md,
        }}
      >
        {section === 'translations' && (
          <TranslationsSection
            active={s.translationEdition}
            onSelect={(id) => s.set('translationEdition', id)}
          />
        )}
        {section === 'reciters' && (
          <RecitersSection
            active={s.reciterId}
            onSelect={(id) => s.set('reciterId', id)}
            locale={locale}
          />
        )}
        {section === 'tafsirs' && (
          <TafsirsSection
            active={s.tafsirEdition}
            onSelect={(id) => s.set('tafsirEdition', id)}
          />
        )}
      </ScrollView>
    </View>
  );
}

function TranslationsSection({
  active,
  onSelect,
}: {
  active: string;
  onSelect: (id: string) => void;
}) {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t } = useT();
  const [editions, setEditions] = useState<Edition[]>([]);
  const [installed, setInstalled] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [list, ids] = await Promise.all([
      listAllEditions(db, 'en'),
      listInstalledTranslations(),
    ]);
    setEditions(list);
    setInstalled(new Set(ids));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const download = async (id: string) => {
    setBusy(id);
    try {
      await downloadTranslation(id);
      await refresh();
      onSelect(id);
    } catch {
      // leave UI as-is; user can retry
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id: string) => {
    setBusy(id);
    try {
      await removeTranslation(id);
      if (active === id) onSelect('eng-abdullahyusufal');
      await refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {editions.slice(0, 80).map((e, i) => {
        const on = active === e.id;
        const have = e.bundled === 1 || installed.has(e.id);
        return (
          <View key={e.id}>
            {i > 0 && <Divider />}
            <View style={{ padding: space.lg, gap: space.sm }}>
              <Pressable
                accessibilityLabel={e.name}
                accessibilityState={{ selected: on }}
                onPress={() => (have ? onSelect(e.id) : download(e.id))}
                style={{ minHeight: 0 }}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="body">{e.author || e.name}</Text>
                    <Text variant="caption" color="inkMuted">
                      {e.id}
                      {e.bundled ? ` · ${t('downloads.installed')}` : ''}
                    </Text>
                  </View>
                  {on && (
                    <Text variant="body" color="accent">
                      ✓
                    </Text>
                  )}
                </Row>
              </Pressable>
              <Row style={{ gap: space.md }}>
                {!have && (
                  <Pressable
                    accessibilityLabel={t('downloads.download')}
                    onPress={() => download(e.id)}
                    disabled={busy === e.id}
                    style={{ minHeight: 0 }}
                  >
                    {busy === e.id ? (
                      <ActivityIndicator color={c.accent} />
                    ) : (
                      <Text variant="footnote" color="accent">
                        {t('downloads.download')}
                      </Text>
                    )}
                  </Pressable>
                )}
                {have && !e.bundled && (
                  <Pressable
                    accessibilityLabel={t('downloads.remove')}
                    onPress={() => remove(e.id)}
                    style={{ minHeight: 0 }}
                  >
                    <Text variant="footnote" color="danger">
                      {t('downloads.remove')}
                    </Text>
                  </Pressable>
                )}
              </Row>
            </View>
          </View>
        );
      })}
    </Card>
  );
}

function RecitersSection({
  active,
  onSelect,
  locale,
}: {
  active: string;
  onSelect: (id: string) => void;
  locale: string;
}) {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t } = useT();
  const [reciters, setReciters] = useState<Reciter[]>([]);
  const [progress, setProgress] = useState<{ id: string; done: number; total: number } | null>(
    null
  );
  // Default offline download target: Al-Fatihah (short), then user can expand later.
  const [surahId] = useState(1);
  const [ayahCount, setAyahCount] = useState(7);

  useEffect(() => {
    listReciters(db).then(setReciters);
    getSurah(db, surahId, locale).then((s) => {
      if (s) setAyahCount(s.ayah_count);
    });
  }, [db, locale, surahId]);

  return (
    <View style={{ gap: space.md }}>
      <Text variant="footnote" color="inkMuted">
        {t('downloads.reciters.hint')}
      </Text>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {reciters.map((r, i) => {
          const on = active === r.id;
          const have = isSurahDownloaded(r.id, surahId, ayahCount);
          const mb = (reciterDiskUsage(r.id) / 1e6).toFixed(1);
          return (
            <View key={r.id}>
              {i > 0 && <Divider />}
              <View style={{ padding: space.lg, gap: space.sm }}>
                <Pressable
                  accessibilityLabel={r.name}
                  accessibilityState={{ selected: on }}
                  onPress={() => onSelect(r.id)}
                  style={{ minHeight: 0 }}
                >
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body">{r.name}</Text>
                      <Text variant="caption" color="inkMuted">
                        {[r.style, r.bitrate].filter(Boolean).join(' · ')}
                        {Number(mb) > 0 ? ` · ${t('downloads.size', { size: mb })}` : ''}
                      </Text>
                    </View>
                    {on && (
                      <Text variant="body" color="accent">
                        ✓
                      </Text>
                    )}
                  </Row>
                </Pressable>
                <Row style={{ gap: space.md }}>
                  {!have ? (
                    <Pressable
                      accessibilityLabel={t('audio.download')}
                      disabled={progress?.id === r.id}
                      onPress={async () => {
                        setProgress({ id: r.id, done: 0, total: ayahCount });
                        await downloadSurah(r, surahId, ayahCount, (p) =>
                          setProgress({ id: r.id, done: p.done, total: p.total })
                        );
                        setProgress(null);
                      }}
                      style={{ minHeight: 0 }}
                    >
                      {progress?.id === r.id ? (
                        <Text variant="footnote" color="accent">
                          {t('audio.downloading', {
                            done: progress.done,
                            total: progress.total,
                          })}
                        </Text>
                      ) : (
                        <Text variant="footnote" color="accent">
                          {t('audio.download')} (1)
                        </Text>
                      )}
                    </Pressable>
                  ) : (
                    <Pressable
                      accessibilityLabel={t('audio.remove')}
                      onPress={() => {
                        removeSurahAudio(r.id, surahId);
                        setReciters((x) => [...x]);
                      }}
                      style={{ minHeight: 0 }}
                    >
                      <Text variant="footnote" color="danger">
                        {t('audio.remove')}
                      </Text>
                    </Pressable>
                  )}
                </Row>
              </View>
            </View>
          );
        })}
      </Card>
    </View>
  );
}

function TafsirsSection({
  active,
  onSelect,
}: {
  active: string;
  onSelect: (id: string) => void;
}) {
  const db = useSQLiteContext();
  const { t } = useT();
  const [langs, setLangs] = useState<string[]>([]);
  const [lang, setLang] = useState('english');
  const [list, setList] = useState<TafsirEdition[]>([]);

  useEffect(() => {
    listTafsirLanguages(db).then((l) => {
      setLangs(l);
      if (l.includes('english')) setLang('english');
      else if (l[0]) setLang(l[0]);
    });
  }, [db]);

  useEffect(() => {
    listTafsirs(db, lang).then(setList);
  }, [db, lang]);

  return (
    <View style={{ gap: space.md }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Row style={{ gap: space.sm }}>
          {langs.slice(0, 20).map((l) => {
            const on = l === lang;
            return (
              <Pressable
                key={l}
                accessibilityLabel={l}
                accessibilityState={{ selected: on }}
                onPress={() => setLang(l)}
                style={{
                  paddingHorizontal: space.md,
                  paddingVertical: space.sm,
                  borderRadius: radius.md,
                  backgroundColor: on ? undefined : undefined,
                  minHeight: 0,
                }}
              >
                <Text variant="footnote" color={on ? 'accent' : 'inkMuted'}>
                  {l}
                </Text>
              </Pressable>
            );
          })}
        </Row>
      </ScrollView>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {list.map((tf, i) => {
          const on = active === tf.slug;
          const cached = cachedSurahCount(tf.slug);
          return (
            <View key={tf.slug}>
              {i > 0 && <Divider />}
              <View style={{ padding: space.lg, gap: space.sm }}>
                <Pressable
                  accessibilityLabel={tf.name}
                  accessibilityState={{ selected: on }}
                  onPress={() => onSelect(tf.slug)}
                  style={{ minHeight: 0 }}
                >
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body">{tf.name}</Text>
                      <Text variant="caption" color="inkMuted">
                        {tf.author ?? tf.slug}
                        {cached > 0 ? ` · ${t('tafsir.cached', { count: cached })}` : ''}
                      </Text>
                    </View>
                    {on && (
                      <Text variant="body" color="accent">
                        ✓
                      </Text>
                    )}
                  </Row>
                </Pressable>
                {cached > 0 && (
                  <Pressable
                    accessibilityLabel={t('downloads.remove')}
                    onPress={() => {
                      removeTafsir(tf.slug);
                      setList((x) => [...x]);
                    }}
                    style={{ minHeight: 0 }}
                  >
                    <Text variant="footnote" color="danger">
                      {t('downloads.remove')}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </Card>
    </View>
  );
}
