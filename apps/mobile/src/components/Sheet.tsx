import React from 'react';
import { Pressable as RNPressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space } from '../theme/tokens';
import { Text } from './ui';
import { useT } from '../hooks/useT';

/**
 * Bottom sheet for focused sub-tasks, per Apple HIG modality guidance:
 * a visible grabber, a dimmed scrim, and tap-outside-to-dismiss.
 */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { c } = useTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <RNPressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        style={{ flex: 1, backgroundColor: c.scrim }}
      />
      <View
        style={{
          backgroundColor: c.bgElevated,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          paddingBottom: insets.bottom + space.lg,
          maxHeight: '85%',
        }}
      >
        <View style={{ alignItems: 'center', paddingTop: space.md }}>
          <View style={{ width: 36, height: 5, borderRadius: 999, backgroundColor: c.rule }} />
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: space.lg,
            paddingVertical: space.lg,
          }}
        >
          <Text variant="headline">{title}</Text>
          <RNPressable
            accessibilityRole="button"
            accessibilityLabel={t('common.done')}
            onPress={onClose}
            hitSlop={12}
          >
            <Text variant="body" color="accent">
              {t('common.done')}
            </Text>
          </RNPressable>
        </View>

        {children}
      </View>
    </View>
  );
}
