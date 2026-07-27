import React, { useCallback, useState } from 'react';
import { Linking, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';

import { Card, Divider, Pressable, Row, Text } from '../../src/components/ui';
import { useTheme } from '../../src/theme/ThemeProvider';
import { radius, space } from '../../src/theme/tokens';
import { useT } from '../../src/hooks/useT';
import { useSettings, type ThemePreference } from '../../src/store/settings';
import { LOCALES, type LocaleCode } from '../../src/i18n';
import { BRAND } from '../../src/brand/brand';
import { getChain, getTotalAyatRead } from '../../src/db/userDb';
import { countMemorising } from '../../src/features/srs';

const THEMES: { value: ThemePreference; key: 'you.theme.system' | 'you.theme.light' | 'you.theme.dark' }[] = [
  { value: 'system', key: 'you.theme.system' },
  { value: 'light', key: 'you.theme.light' },
  { value: 'dark', key: 'you.theme.dark' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="caption" color="inkMuted" style={{ letterSpacing: 0.6 }}>
        {title.toUpperCase()}
      </Text>
      <Card style={{ padding: 0, overflow: 'hidden' }}>{children}</Card>
    </View>
  );
}

export default function YouScreen() {
  const { c } = useTheme();
  const { t, locale } = useT();
  const insets = useSafeAreaInsets();
  const s = useSettings();

  const [stats, setStats] = useState({ read: 0, chain: 0, longest: 0, memorising: 0 });

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [read, chain, memorising] = await Promise.all([
          getTotalAyatRead(),
          getChain(),
          countMemorising(),
        ]);
        setStats({ read, chain: chain.length, longest: chain.longest, memorising });
      })();
    }, [])
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + space.lg,
        paddingHorizontal: space.lg,
        paddingBottom: space.xxxl,
        gap: space.xl,
      }}
    >
      <Text variant="display">{t('you.title')}</Text>

      {/* Progress — personal only. No comparison to anyone else, ever. */}
      <Card>
        <Row style={{ justifyContent: 'space-around' }}>
          <Stat value={stats.read} label={t('you.progress')} />
          <Stat value={stats.longest} label={t('you.longestChain')} />
          <Stat value={stats.memorising} label={t('review.mastery.memorised')} />
        </Row>
      </Card>

      <Section title={t('you.appearance')}>
        <View style={{ padding: space.lg, gap: space.md }}>
          <Text variant="body">{t('you.theme')}</Text>
          <Row style={{ gap: space.sm }}>
            {THEMES.map(({ value, key }) => {
              const on = s.theme === value;
              return (
                <Pressable
                  key={value}
                  accessibilityLabel={t(key)}
                  accessibilityState={{ selected: on }}
                  onPress={() => s.set('theme', value)}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    paddingVertical: space.md,
                    borderRadius: radius.md,
                    backgroundColor: on ? c.accentSoft : c.surfaceAlt,
                  }}
                >
                  <Text variant="footnote" color={on ? 'accent' : 'inkMuted'}>
                    {t(key)}
                  </Text>
                </Pressable>
              );
            })}
          </Row>
        </View>
      </Section>

      <Section title={t('you.language')}>
        {(Object.keys(LOCALES) as LocaleCode[]).map((code, i) => {
          const on = locale === code;
          return (
            <View key={code}>
              {i > 0 && <Divider />}
              <Pressable
                accessibilityLabel={LOCALES[code].label}
                accessibilityState={{ selected: on }}
                onPress={() => s.set('locale', code)}
                style={{ paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 0 }}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text variant="body">{LOCALES[code].native}</Text>
                  {on && (
                    <Text variant="body" color="accent">
                      ✓
                    </Text>
                  )}
                </Row>
              </Pressable>
            </View>
          );
        })}
      </Section>

      <Section title={t('you.reading')}>
        <View style={{ paddingHorizontal: space.lg }}>
          <ToggleRow
            label={t('reader.translation')}
            value={s.showTranslation}
            onChange={(v) => s.set('showTranslation', v)}
          />
          <Divider />
          <ToggleRow
            label={t('reader.transliteration')}
            value={s.showTransliteration}
            onChange={(v) => s.set('showTransliteration', v)}
          />
          <Divider />
          <ToggleRow
            label={t('reader.tajweed')}
            value={s.showTajweed}
            onChange={(v) => s.set('showTajweed', v)}
          />
          <Divider />
          <ToggleRow
            label={t('reader.tajweedLabels')}
            value={s.tajweedLabels}
            onChange={(v) => s.set('tajweedLabels', v)}
          />
        </View>
      </Section>

      <Section title={t('you.privacy')}>
        <View style={{ padding: space.lg }}>
          <Text variant="footnote" color="inkMuted">
            {t('you.privacy.body')}
          </Text>
        </View>
      </Section>

      <Section title={t('you.about')}>
        <View style={{ padding: space.lg, gap: space.md }}>
          <Text variant="footnote" color="inkMuted">
            {t('you.about.sanad')}
          </Text>
          <Divider />
          <Pressable
            accessibilityLabel={t('you.donate')}
            onPress={() => Linking.openURL(BRAND.donateUrl).catch(() => {})}
            style={{ minHeight: 0 }}
          >
            <Text variant="body" color="accent">
              {t('you.donate')}
            </Text>
            <View style={{ height: space.xs }} />
            <Text variant="footnote" color="inkMuted">
              {t('you.donate.body')}
            </Text>
          </Pressable>
        </View>
      </Section>

      <Text variant="caption" color="inkFaint" center>
        {BRAND.name} · {BRAND.nameAr}
      </Text>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', gap: space.xs }}>
      <Text variant="title" color="gold">
        {value}
      </Text>
      <Text variant="caption" color="inkMuted" center>
        {label}
      </Text>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { c } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: space.md }}>
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: c.accent, false: c.rule }}
      />
    </Row>
  );
}
