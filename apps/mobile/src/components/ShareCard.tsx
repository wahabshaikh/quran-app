/**
 * Offscreen share card — Arabic + translation + reference + watermark.
 * Captured with react-native-view-shot and handed to the system share sheet.
 */
import React, { forwardRef } from 'react';
import { View } from 'react-native';

import { Text } from './ui';
import { BRAND } from '../brand/brand';
import { arabicFontStyle } from '../theme/fonts';
import { radius, space } from '../theme/tokens';

export type ShareCardProps = {
  arabic: string;
  translation?: string | null;
  reference: string;
  width?: number;
};

export const ShareCard = forwardRef<View, ShareCardProps>(function ShareCard(
  { arabic, translation, reference, width = 1080 },
  ref
) {
  // Fixed parchment palette — shared images should look the same in either theme.
  const bg = '#FBF7F0';
  const ink = '#1C1A17';
  const muted = '#6B6459';
  const gold = '#B0842B';
  const rule = '#E7DFD2';

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{
        width,
        backgroundColor: bg,
        padding: space.xxl,
        gap: space.xl,
      }}
    >
      <View
        style={{
          borderWidth: 1,
          borderColor: rule,
          borderRadius: radius.lg,
          padding: space.xl,
          gap: space.lg,
          backgroundColor: '#FFFFFF',
        }}
      >
        <Text
          allowFontScaling={false}
          style={{
            ...arabicFontStyle,
            fontSize: 44,
            lineHeight: 88,
            color: ink,
            textAlign: 'right',
            writingDirection: 'rtl',
          }}
        >
          {arabic}
        </Text>
        {translation ? (
          <Text
            allowFontScaling={false}
            style={{ fontSize: 22, lineHeight: 32, color: muted }}
          >
            {translation}
          </Text>
        ) : null}
        <Text
          allowFontScaling={false}
          style={{ fontSize: 16, color: gold, letterSpacing: 0.4 }}
        >
          — {reference}
        </Text>
      </View>
      <Text
        allowFontScaling={false}
        style={{ fontSize: 14, color: muted, textAlign: 'center' }}
      >
        {BRAND.name} · {BRAND.siteUrl.replace(/^https?:\/\//, '')}
      </Text>
    </View>
  );
});
