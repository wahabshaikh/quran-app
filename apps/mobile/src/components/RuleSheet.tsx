import React from 'react';
import { View } from 'react-native';
import { Sheet } from './Sheet';
import { Text } from './ui';
import { useTheme } from '../theme/ThemeProvider';
import { TAJWEED_COLORS, radius, space, type TajweedRule } from '../theme/tokens';
import { useT } from '../hooks/useT';
import type { TranslationKey } from '../i18n';

/**
 * Explains one tajweed rule, opened by tapping a coloured span in the reader.
 *
 * This is what makes colour not-the-only-signal, and it is also the app's main
 * teaching moment: the rule is explained exactly when the reader meets it.
 */
export function RuleSheet({ rule, onClose }: { rule: TajweedRule; onClose: () => void }) {
  const { c, scheme } = useTheme();
  const { t } = useT();
  const name = t(`tajweed.${rule}` as TranslationKey);
  const desc = t(`tajweed.${rule}.desc` as TranslationKey);

  return (
    <Sheet title={name} onClose={onClose}>
      <View style={{ paddingHorizontal: space.lg, gap: space.lg, paddingBottom: space.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
            backgroundColor: c.surfaceAlt,
            borderRadius: radius.md,
            padding: space.lg,
          }}
        >
          <View
            style={{
              width: 12,
              height: 40,
              borderRadius: 999,
              backgroundColor: TAJWEED_COLORS[rule][scheme],
            }}
          />
          <Text variant="body" style={{ flex: 1 }}>
            {desc}
          </Text>
        </View>

        <Text variant="footnote" color="inkFaint">
          {t('you.about.sanad')}
        </Text>
      </View>
    </Sheet>
  );
}
