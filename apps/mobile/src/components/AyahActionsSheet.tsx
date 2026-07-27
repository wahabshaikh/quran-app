import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';

import { Sheet } from './Sheet';
import { Divider, Pressable, Row, Text } from './ui';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space } from '../theme/tokens';
import { useT } from '../hooks/useT';
import { BRAND } from '../brand/brand';
import { getWords, countRoot } from '../db/queries';
import type { AyahFull, Word } from '../db/types';
import { addToMemorisation } from '../features/srs';
import { arabicFontStyle } from '../theme/fonts';
import { useAyahImageShare } from '../features/shareAyah';

/**
 * Long-press an ayah to get at everything you can do with it: inspect each
 * word's grammar, memorise it, share it as an image, or open it in the Studio.
 */
export function AyahActionsSheet({
  ayah,
  surahName,
  onClose,
}: {
  ayah: AyahFull;
  surahName: string;
  onClose: () => void;
}) {
  const db = useSQLiteContext();
  const { c } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const [words, setWords] = useState<Word[]>([]);
  const [selected, setSelected] = useState<Word | null>(null);
  const [rootCount, setRootCount] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const { ShareHost, shareImage } = useAyahImageShare();

  useEffect(() => {
    getWords(db, ayah.id).then(setWords);
  }, [db, ayah.id]);

  useEffect(() => {
    if (selected?.root) countRoot(db, selected.root).then(setRootCount);
    else setRootCount(null);
  }, [db, selected]);

  const reference = `${surahName} ${ayah.surah}:${ayah.ayah}`;

  const share = () => {
    shareImage({
      arabic: ayah.text,
      translation: ayah.translation,
      reference,
    }).catch(() => {});
  };

  const openStudio = () => {
    Linking.openURL(`${BRAND.studioUrl}?s=${ayah.surah}&a=${ayah.ayah}`).catch(() => {});
  };

  const memorise = async () => {
    await addToMemorisation(ayah.id);
    setAdded(true);
  };

  return (
    <Sheet title={reference} onClose={onClose}>
      <ShareHost
        arabic={ayah.text}
        translation={ayah.translation}
        reference={reference}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: space.lg }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: space.lg,
            gap: space.sm,
            flexDirection: 'row-reverse',
          }}
        >
          {words.map((w) => {
            const on = selected?.id === w.id;
            return (
              <Pressable
                key={w.id}
                accessibilityLabel={w.gloss ? `${w.text}, ${w.gloss}` : w.text}
                accessibilityState={{ selected: on }}
                onPress={() => setSelected(on ? null : w)}
                style={{
                  paddingHorizontal: space.md,
                  paddingVertical: space.sm,
                  borderRadius: radius.sm,
                  backgroundColor: on ? c.accentSoft : c.surfaceAlt,
                  minHeight: 0,
                  alignItems: 'center',
                }}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    ...arabicFontStyle,
                    fontSize: 24,
                    lineHeight: 44,
                    color: on ? c.accent : c.ink,
                    writingDirection: 'rtl',
                  }}
                >
                  {w.text}
                </Text>
                {w.gloss ? (
                  <Text variant="caption" color="inkMuted">
                    {w.gloss}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>

        {selected && (
          <View
            style={{
              margin: space.lg,
              padding: space.lg,
              borderRadius: radius.md,
              backgroundColor: c.surfaceAlt,
              gap: space.sm,
            }}
          >
            {selected.gloss ? <Text variant="body">{selected.gloss}</Text> : null}
            {selected.root ? (
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="caption" color="inkMuted">
                  {t('word.root')}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={{ ...arabicFontStyle, fontSize: 20, color: c.ink }}
                >
                  {selected.root}
                  {rootCount !== null ? ` · ${rootCount}×` : ''}
                </Text>
              </Row>
            ) : null}
            {selected.lemma ? (
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="caption" color="inkMuted">
                  {t('word.lemma')}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={{ ...arabicFontStyle, fontSize: 20, color: c.ink }}
                >
                  {selected.lemma}
                </Text>
              </Row>
            ) : null}
            {selected.pos ? (
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="caption" color="inkMuted">
                  {t('word.pos')}
                </Text>
                <Text variant="body">{selected.pos}</Text>
              </Row>
            ) : null}
            {!selected.root && !selected.lemma && !selected.pos && !selected.gloss ? (
              <Text variant="footnote" color="inkMuted">
                {t('word.noMorphology')}
              </Text>
            ) : null}
          </View>
        )}

        <Divider />

        <Action
          label={t('study.open')}
          onPress={() => {
            onClose();
            router.push(`/ayah/${ayah.id}`);
          }}
        />
        <Action
          label={added ? t('review.mastery.memorised') : t('review.addToMemorise')}
          onPress={memorise}
          disabled={added}
        />
        <Action label={t('reader.share')} onPress={share} />
        <Action label={t('reader.makeVideo')} onPress={openStudio} />
      </ScrollView>
    </Sheet>
  );
}

function Action({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <>
      <Pressable
        accessibilityLabel={label}
        onPress={onPress}
        disabled={disabled}
        style={{
          paddingHorizontal: space.lg,
          paddingVertical: space.lg,
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text variant="body" color={disabled ? 'inkMuted' : 'accent'}>
          {label}
        </Text>
      </Pressable>
      <Divider />
    </>
  );
}
