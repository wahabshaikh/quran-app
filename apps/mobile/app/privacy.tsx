/**
 * Privacy policy — honest and short: no account, no analytics, no telemetry.
 * Audio and translation downloads are the only network calls, and they are optional.
 */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Card, Pressable, Text } from '../src/components/ui';
import { useTheme } from '../src/theme/ThemeProvider';
import { space } from '../src/theme/tokens';
import { useT } from '../src/hooks/useT';
import { BRAND } from '../src/brand/brand';

const SECTIONS: { titleKey: string; bodyKey: string }[] = [
  { titleKey: 'privacy.whatWeCollect.title', bodyKey: 'privacy.whatWeCollect.body' },
  { titleKey: 'privacy.network.title', bodyKey: 'privacy.network.body' },
  { titleKey: 'privacy.storage.title', bodyKey: 'privacy.storage.body' },
  { titleKey: 'privacy.children.title', bodyKey: 'privacy.children.body' },
  { titleKey: 'privacy.contact.title', bodyKey: 'privacy.contact.body' },
];

export default function PrivacyScreen() {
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
        <Text variant="title">{t('you.privacy')}</Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: space.lg,
          paddingBottom: insets.bottom + space.xxxl,
          gap: space.md,
        }}
      >
        <Text variant="body" color="inkMuted">
          {t('you.privacy.body')}
        </Text>
        {SECTIONS.map((s) => (
          <Card key={s.titleKey} style={{ gap: space.sm }}>
            <Text variant="headline">{t(s.titleKey as never)}</Text>
            <Text variant="footnote" color="inkMuted">
              {t(s.bodyKey as never, { email: BRAND.supportEmail, name: BRAND.name })}
            </Text>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
