import React, { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';

import { Card, Divider, Pressable, Row, Text } from '../../src/components/ui';
import { useTheme } from '../../src/theme/ThemeProvider';
import { TAJWEED_COLORS, radius, space } from '../../src/theme/tokens';
import { useT } from '../../src/hooks/useT';
import { launchCurriculum } from '../../src/features/curriculum';
import { getCompletedLessons } from '../../src/features/lessonProgress';

export default function LearnScreen() {
  const { c, scheme } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [done, setDone] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      getCompletedLessons().then(setDone);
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
      <View>
        <Text variant="display">{t('learn.title')}</Text>
        <View style={{ height: space.xs }} />
        <Text variant="callout" color="inkMuted">
          {t('learn.subtitle')}
        </Text>
      </View>

      {launchCurriculum().map((unit) => {
        const completed = unit.lessons.filter((l) => done.has(l.id)).length;
        return (
          <View key={unit.id} style={{ gap: space.md }}>
            <View>
              <Text variant="caption" color="gold" style={{ letterSpacing: 0.8 }}>
                {t('learn.unit', { number: unit.number }).toUpperCase()}
              </Text>
              <View style={{ height: space.xs }} />
              <Text variant="headline">{unit.title}</Text>
              <Text variant="footnote" color="inkMuted">
                {unit.subtitle}
              </Text>
              <View style={{ height: space.xs }} />
              <Text variant="caption" color="inkFaint">
                {completed}/{unit.lessons.length}
              </Text>
            </View>

            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {unit.lessons.map((lesson, i) => {
                const isDone = done.has(lesson.id);
                // Lessons unlock in order, but nothing here gates the mushaf —
                // only the lesson sequence itself. See docs/DESIGN.md §1.
                const prev = i > 0 ? unit.lessons[i - 1] : null;
                const locked = prev ? !done.has(prev.id) : false;
                const tint = lesson.rule ? TAJWEED_COLORS[lesson.rule][scheme] : c.accent;

                return (
                  <View key={lesson.id}>
                    {i > 0 && <Divider />}
                    <Pressable
                      accessibilityLabel={t(lesson.titleKey as never)}
                      accessibilityState={{ disabled: locked }}
                      disabled={locked}
                      onPress={() => router.push(`/lesson/${lesson.id}`)}
                      style={{ padding: space.lg, opacity: locked ? 0.45 : 1, minHeight: 0 }}
                    >
                      <Row>
                        <View
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: radius.full,
                            backgroundColor: isDone ? tint : c.surfaceAlt,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text
                            variant="caption"
                            style={{ color: isDone ? '#fff' : c.inkFaint, fontWeight: '700' }}
                          >
                            {isDone ? '✓' : i + 1}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text variant="body">{t(lesson.titleKey as never)}</Text>
                          {locked && (
                            <Text variant="caption" color="inkFaint">
                              {t('learn.locked')}
                            </Text>
                          )}
                        </View>
                      </Row>
                    </Pressable>
                  </View>
                );
              })}
            </Card>
          </View>
        );
      })}
    </ScrollView>
  );
}
