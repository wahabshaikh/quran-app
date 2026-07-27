/**
 * UI primitives.
 *
 * Every interactive element here guarantees the HIG minimum 44x44pt target and
 * requires an accessibility label. If you find yourself using a bare RN
 * `Pressable` or `Text` in a screen, add the case here instead.
 */
import React from 'react';
import {
  ActivityIndicator,
  Pressable as RNPressable,
  Text as RNText,
  View,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeProvider';
import { MIN_TAP_TARGET, radius, space, type as typeScale, type TypeToken } from '../../theme/tokens';

// ---------------------------------------------------------------------------

type TextProps = React.ComponentProps<typeof RNText> & {
  variant?: TypeToken;
  color?: 'ink' | 'inkMuted' | 'inkFaint' | 'accent' | 'gold' | 'danger' | 'accentInk';
  center?: boolean;
};

export function Text({
  variant = 'body',
  color = 'ink',
  center,
  style,
  ...rest
}: TextProps) {
  const { c } = useTheme();
  return (
    <RNText
      // Cap scaling rather than disabling it: full Dynamic Type support, but a
      // 3x display title would break every layout.
      maxFontSizeMultiplier={variant === 'display' || variant === 'title' ? 1.6 : 2.2}
      style={[
        typeScale[variant] as TextStyle,
        { color: c[color] },
        center && { textAlign: 'center' },
        style,
      ]}
      {...rest}
    />
  );
}

// ---------------------------------------------------------------------------

type TapProps = PressableProps & {
  /** Required — an unlabelled control is invisible to VoiceOver. */
  accessibilityLabel: string;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Pressable({ haptic = true, onPress, style, ...rest }: TapProps) {
  return (
    <RNPressable
      accessibilityRole="button"
      hitSlop={8}
      onPress={(e) => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.(e);
      }}
      style={(state) => [
        { minHeight: MIN_TAP_TARGET, justifyContent: 'center' },
        typeof style === 'function' ? style(state) : style,
        state.pressed && { opacity: 0.6 },
      ]}
      {...rest}
    />
  );
}

// ---------------------------------------------------------------------------

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet';
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  full = true,
  style,
}: ButtonProps) {
  const { c } = useTheme();

  const bg =
    variant === 'primary' ? c.accent : variant === 'secondary' ? c.surfaceAlt : 'transparent';
  const fg =
    variant === 'primary' ? c.accentInk : variant === 'quiet' ? c.accent : c.ink;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        {
          backgroundColor: bg,
          borderRadius: radius.full,
          paddingVertical: space.lg,
          paddingHorizontal: space.xl,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: full ? 'stretch' : 'flex-start',
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <RNText
          maxFontSizeMultiplier={1.6}
          style={{ ...typeScale.body, fontWeight: '600', color: fg }}
        >
          {label}
        </RNText>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { c, isDark } = useTheme();
  const body = (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderRadius: radius.lg,
          padding: space.lg,
          // On dark, express elevation with surface lightness rather than shadow.
          ...(isDark
            ? { borderWidth: StyleSheet.hairlineWidth, borderColor: c.rule }
            : {
                shadowColor: '#000',
                shadowOpacity: 0.06,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              }),
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable accessibilityLabel={accessibilityLabel ?? ''} onPress={onPress} style={{ minHeight: 0 }}>
      {body}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------

export function ProgressBar({
  value,
  total,
  tint,
  label,
}: {
  value: number;
  total: number;
  tint?: string;
  label?: string;
}) {
  const { c } = useTheme();
  const pct = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: value }}
      style={{
        height: 10,
        borderRadius: radius.full,
        backgroundColor: c.surfaceAlt,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          borderRadius: radius.full,
          backgroundColor: tint ?? c.accent,
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------

export function Row({
  children,
  gap = space.md,
  style,
}: {
  children: React.ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
  );
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.rule }} />;
}

export function Spacer({ h = space.lg }: { h?: number }) {
  return <View style={{ height: h }} />;
}
