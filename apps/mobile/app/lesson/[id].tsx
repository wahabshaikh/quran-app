import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Haptics from 'expo-haptics';

import { AyahText } from '../../src/components/AyahText';
import { Button, Card, Pressable, ProgressBar, Text } from '../../src/components/ui';
import { useTheme } from '../../src/theme/ThemeProvider';
import { TAJWEED_COLORS, radius, space, type TajweedRule } from '../../src/theme/tokens';
import { useT } from '../../src/hooks/useT';
import { useSettings } from '../../src/store/settings';
import { findLesson } from '../../src/features/curriculum';
import { completeLesson } from '../../src/features/lessonProgress';
import { buildQuestions, type Question } from '../../src/features/lessonEngine';
import type { TranslationKey } from '../../src/i18n';

type Phase = 'teach' | 'quiz' | 'done';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { c, scheme } = useTheme();
  const { t, locale } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const arabicSizeIndex = useSettings((s) => s.arabicSizeIndex);

  const found = useMemo(() => findLesson(String(id)), [id]);
  const [phase, setPhase] = useState<Phase>('teach');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => {
    if (!found?.lesson.rule || !found.unit.shipInV1) return;
    buildQuestions(db, found.lesson.rule, locale).then(setQuestions);
  }, [db, found, locale]);

  if (!found || !found.unit.shipInV1) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.xl, padding: space.lg }}>
        <Text variant="headline">{t('error.generic.title')}</Text>
      </View>
    );
  }

  const { lesson } = found;
  const q = questions[index];
  const answered = picked !== null;
  const isCorrect = answered && q && picked === q.answer;

  const submit = (choice: string) => {
    if (answered || !q) return;
    setPicked(choice);
    const right = choice === q.answer;
    if (right) {
      setCorrectCount((n) => n + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    // Deliberately no error haptic — a buzz for a wrong answer about scripture
    // reads as punishment. See docs/DESIGN.md §3.
  };

  const next = async () => {
    setPicked(null);
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
    } else {
      const score = questions.length ? correctCount / questions.length : 1;
      await completeLesson(lesson.id, score);
      setPhase('done');
    }
  };

  const tint = lesson.rule ? TAJWEED_COLORS[lesson.rule][scheme] : c.accent;

  // ---------------------------------------------------------------- teaching
  if (phase === 'teach') {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm }}>
        <Header onClose={() => router.back()} />
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
          <View style={{ height: 6, width: 56, borderRadius: 999, backgroundColor: tint }} />
          <Text variant="title">{t(lesson.titleKey as TranslationKey)}</Text>
          <Text variant="body" color="inkMuted" style={{ lineHeight: 26 }}>
            {lesson.body}
          </Text>

          <Card style={{ backgroundColor: c.surfaceAlt }}>
            <Text variant="caption" color="gold" style={{ letterSpacing: 0.8 }}>
              {t('learn.explain').toUpperCase()}
            </Text>
            <View style={{ height: space.sm }} />
            <Text variant="body">{lesson.takeaway}</Text>
          </Card>
        </ScrollView>

        <View style={{ padding: space.lg, paddingBottom: insets.bottom + space.lg }}>
          <Button
            label={questions.length ? t('common.start') : t('common.loading')}
            onPress={() => setPhase('quiz')}
            disabled={!questions.length}
          />
        </View>
      </View>
    );
  }

  // -------------------------------------------------------------------- done
  if (phase === 'done') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.bg,
          padding: space.lg,
          paddingTop: insets.top + space.xxxl,
          gap: space.lg,
        }}
      >
        <Text variant="display">{t('learn.complete')}</Text>
        <Text variant="body" color="inkMuted">
          {t('common.of', { current: correctCount, total: questions.length })}
        </Text>
        <View style={{ flex: 1 }} />
        <Button label={t('common.done')} onPress={() => router.back()} />
      </View>
    );
  }

  // -------------------------------------------------------------------- quiz
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm }}>
      <Header onClose={() => router.back()} />
      <View style={{ paddingHorizontal: space.lg }}>
        <ProgressBar value={index} total={questions.length} tint={tint} label={t('learn.title')} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <Text variant="headline">{q?.prompt ?? ''}</Text>

        {q && (
          <Card>
            <AyahText
              text={q.ayahText}
              spans={q.spans}
              // The letters in question are always marked, so the learner knows
              // what is being asked — but they are only *coloured* (i.e. named)
              // once the answer is in, so the palette can't give it away.
              visibleRules={q.revealRule ? [q.revealRule] : []}
              highlightMode={answered ? 'rule' : 'neutral'}
              sizeIndex={arabicSizeIndex}
              selectable={false}
            />
            <View style={{ height: space.sm }} />
            <Text variant="caption" color="inkFaint">
              {q.reference}
            </Text>
          </Card>
        )}

        <View style={{ gap: space.sm }}>
          {q?.choices.map((choice) => {
            const chosen = picked === choice;
            const showRight = answered && choice === q.answer;
            const showWrong = chosen && !isCorrect;
            return (
              <Pressable
                key={choice}
                accessibilityLabel={choice}
                accessibilityState={{ selected: chosen }}
                onPress={() => submit(choice)}
                style={{
                  padding: space.lg,
                  borderRadius: radius.md,
                  borderWidth: 2,
                  borderColor: showRight ? c.success : showWrong ? c.danger : c.rule,
                  backgroundColor: showRight
                    ? c.accentSoft
                    : showWrong
                      ? c.surfaceAlt
                      : c.surface,
                  minHeight: 0,
                }}
              >
                <Text variant="body">{choice}</Text>
              </Pressable>
            );
          })}
        </View>

        {answered && (
          <Card style={{ backgroundColor: c.surfaceAlt }}>
            <Text variant="body" color={isCorrect ? 'accent' : 'ink'}>
              {isCorrect ? t('learn.correct') : t('learn.incorrect')}
            </Text>
            <View style={{ height: space.xs }} />
            <Text variant="footnote" color="inkMuted">
              {q?.explanation}
            </Text>
          </Card>
        )}
      </ScrollView>

      <View style={{ padding: space.lg, paddingBottom: insets.bottom + space.lg }}>
        <Button label={t('common.next')} onPress={next} disabled={!answered} />
      </View>
    </View>
  );
}

function Header({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  return (
    <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md, alignItems: 'flex-start' }}>
      <Pressable accessibilityLabel={t('common.close')} onPress={onClose}>
        <Text variant="body" color="accent">
          {t('common.close')}
        </Text>
      </Pressable>
    </View>
  );
}
