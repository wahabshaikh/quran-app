import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, Pressable, Row, Text } from '../src/components/ui';
import { useTheme } from '../src/theme/ThemeProvider';
import { radius, space } from '../src/theme/tokens';
import { useT } from '../src/hooks/useT';
import { useSettings, type WirdSize } from '../src/store/settings';
import { LOCALES, type LocaleCode } from '../src/i18n';
import { BRAND } from '../src/brand/brand';
import { arabicFontStyle } from '../src/theme/fonts';

/**
 * Onboarding: under 45 seconds, skippable, no account.
 *
 * Three questions only — language, daily portion, reminder. Everything else has
 * a sensible default the user can change later. See docs/DESIGN.md §2.
 */
const STEPS = ['welcome', 'language', 'goal', 'ready'] as const;
type Step = (typeof STEPS)[number];

const WIRD_OPTIONS: WirdSize[] = [1, 3, 5, 10, 20];

export default function Onboarding() {
  const { c } = useTheme();
  const { t, locale } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const s = useSettings();
  const [step, setStep] = useState<Step>('welcome');

  const advance = () => {
    const i = STEPS.indexOf(step);
    if (i < STEPS.length - 1) setStep(STEPS[i + 1]);
    else finish();
  };

  const finish = () => {
    s.set('onboarded', true);
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: space.xxl, gap: space.lg }}>
        {step === 'welcome' && (
          <>
            <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl }}>
              <Text
                allowFontScaling={false}
                style={{ ...arabicFontStyle, fontSize: 56, color: c.gold }}
              >
                {BRAND.nameAr}
              </Text>
              <Text variant="title">{BRAND.name}</Text>
              <Text variant="callout" color="inkMuted" center>
                {t('app.tagline')}
              </Text>
            </View>
            <Text variant="title" center>
              {t('onboarding.welcome.title')}
            </Text>
            <Text variant="body" color="inkMuted" center>
              {t('onboarding.welcome.body')}
            </Text>
          </>
        )}

        {step === 'language' && (
          <>
            <Text variant="title">{t('onboarding.language.title')}</Text>
            <Text variant="body" color="inkMuted">
              {t('onboarding.language.body')}
            </Text>
            <View style={{ gap: space.sm, marginTop: space.md }}>
              {(Object.keys(LOCALES) as LocaleCode[]).map((code) => {
                const on = locale === code;
                return (
                  <Pressable
                    key={code}
                    accessibilityLabel={LOCALES[code].label}
                    accessibilityState={{ selected: on }}
                    onPress={() => s.set('locale', code)}
                    style={{
                      paddingHorizontal: space.lg,
                      paddingVertical: space.md,
                      borderRadius: radius.md,
                      borderWidth: 2,
                      borderColor: on ? c.accent : c.rule,
                      backgroundColor: on ? c.accentSoft : c.surface,
                    }}
                  >
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text variant="body">{LOCALES[code].native}</Text>
                      <Text variant="footnote" color="inkFaint">
                        {LOCALES[code].label}
                      </Text>
                    </Row>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {step === 'goal' && (
          <>
            <Text variant="title">{t('onboarding.goal.title')}</Text>
            <Text variant="body" color="inkMuted">
              {t('onboarding.goal.body')}
            </Text>
            <View style={{ gap: space.sm, marginTop: space.md }}>
              {WIRD_OPTIONS.map((size) => {
                const on = s.wirdSize === size;
                const hintKey = `onboarding.goal.hint.${size}` as never;
                const hint = t(hintKey);
                return (
                  <Pressable
                    key={size}
                    accessibilityLabel={t('onboarding.goal.ayat', { count: size })}
                    accessibilityState={{ selected: on }}
                    onPress={() => s.set('wirdSize', size)}
                    style={{
                      paddingHorizontal: space.lg,
                      paddingVertical: space.lg,
                      borderRadius: radius.md,
                      borderWidth: 2,
                      borderColor: on ? c.accent : c.rule,
                      backgroundColor: on ? c.accentSoft : c.surface,
                    }}
                  >
                    <Text variant="body">{t('onboarding.goal.ayat', { count: size })}</Text>
                    {hint !== hintKey && (
                      <Text variant="footnote" color="inkMuted">
                        {hint}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {step === 'ready' && (
          <View style={{ gap: space.lg, paddingTop: space.xxl }}>
            <Text variant="display">{t('onboarding.ready.title')}</Text>
            <Text variant="body" color="inkMuted">
              {t('onboarding.ready.body')}
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={{ padding: space.lg, paddingBottom: insets.bottom + space.lg, gap: space.sm }}>
        <Button
          label={step === 'welcome' ? t('onboarding.welcome.cta') : step === 'ready' ? t('common.start') : t('common.next')}
          onPress={advance}
        />
        {step !== 'ready' && step !== 'welcome' && (
          <Button label={t('common.skip')} variant="quiet" onPress={finish} />
        )}
      </View>
    </View>
  );
}
