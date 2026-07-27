import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, type ColorValue } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useT } from '../../src/hooks/useT';

/**
 * Tab icons.
 *
 * Drawn inline rather than pulled from an icon pack: five icons is not worth a
 * dependency, and it keeps the visual language ours (see docs/BRAND.md).
 */
function Icon({ name, color, focused }: { name: string; color: ColorValue; focused: boolean }) {
  const w = focused ? 2.4 : 1.9;
  const common = {
    stroke: color,
    strokeWidth: w,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      {name === 'today' && (
        <>
          <Path d="M12 3.5 L14.2 9 L20 9.6 L15.7 13.4 L17 19 L12 16 L7 19 L8.3 13.4 L4 9.6 L9.8 9 Z" {...common} />
        </>
      )}
      {name === 'read' && (
        <>
          <Path d="M4 5.5h6a2 2 0 0 1 2 2V19a2.5 2.5 0 0 0-2.5-2H4z" {...common} />
          <Path d="M20 5.5h-6a2 2 0 0 0-2 2V19a2.5 2.5 0 0 1 2.5-2H20z" {...common} />
        </>
      )}
      {name === 'learn' && (
        <>
          <Path d="M12 4 L21 8.5 L12 13 L3 8.5 Z" {...common} />
          <Path d="M6.5 10.5v4.8c0 1.6 2.6 2.9 5.5 2.9s5.5-1.3 5.5-2.9v-4.8" {...common} />
        </>
      )}
      {name === 'review' && (
        <>
          <Path d="M20 12a8 8 0 1 1-2.6-5.9" {...common} />
          <Path d="M20 4v4.5h-4.5" {...common} />
        </>
      )}
      {name === 'you' && (
        <>
          <Circle cx={12} cy={8.5} r={3.6} {...common} />
          <Path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6" {...common} />
        </>
      )}
    </Svg>
  );
}

export default function TabLayout() {
  const { c } = useTheme();
  const { t } = useT();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.inkFaint,
        tabBarStyle: {
          backgroundColor: c.bgElevated,
          borderTopColor: c.rule,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tab.today'),
          tabBarIcon: ({ color, focused }) => <Icon name="today" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="read"
        options={{
          title: t('tab.read'),
          tabBarIcon: ({ color, focused }) => <Icon name="read" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: t('tab.learn'),
          tabBarIcon: ({ color, focused }) => <Icon name="learn" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: t('tab.review'),
          tabBarIcon: ({ color, focused }) => <Icon name="review" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="you"
        options={{
          title: t('tab.you'),
          tabBarIcon: ({ color, focused }) => <Icon name="you" color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
