import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from './ui';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space } from '../theme/tokens';
import { useT } from '../hooks/useT';

/**
 * The chain: consecutive days of practice.
 *
 * Interlocking links, not a flame — the streak metaphor here is *continuity of
 * transmission*, not a burning thing you are about to lose. Inactive days are
 * shown in muted ink rather than red: missing a day is not a failure state.
 */
export function ChainBadge({ days, active }: { days: number; active: boolean }) {
  const { c } = useTheme();
  const { t } = useT();
  const tint = active ? c.gold : c.inkFaint;

  return (
    <View
      accessible
      accessibilityLabel={`${t('today.chain.label')}: ${t('today.chain', { count: days })}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        backgroundColor: active ? c.goldSoft : c.surfaceAlt,
        borderRadius: radius.full,
        paddingHorizontal: space.md,
        paddingVertical: space.sm,
      }}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path
          d="M9.5 14.5 L14.5 9.5 M8 11 L6 13 a3.5 3.5 0 0 0 5 5 l2-2 M16 13 l2-2 a3.5 3.5 0 0 0-5-5 l-2 2"
          stroke={tint}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <Text variant="caption" style={{ color: tint, fontWeight: '700' }}>
        {days}
      </Text>
    </View>
  );
}
