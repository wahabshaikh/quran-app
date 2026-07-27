import React from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { Sheet } from './Sheet';
import { Pressable, Row, Text } from './ui';
import { AyahText } from './AyahText';
import { useTheme } from '../theme/ThemeProvider';
import { ARABIC_SIZES, TAJWEED_COLORS, radius, space, type TajweedRule } from '../theme/tokens';
import { useT } from '../hooks/useT';
import { useSettings } from '../store/settings';
import type { TranslationKey } from '../i18n';

const PREVIEW = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

/** Rules offered in the reader. Order matches the curriculum in Learn. */
const RULES: TajweedRule[] = [
  'ghunnah',
  'qalqalah',
  'madd_2',
  'hamzat_wasl',
  'lam_shamsiyyah',
  'ikhfa',
  'idghaam_ghunnah',
  'idghaam_no_ghunnah',
  'iqlab',
];

function SettingRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  const { c } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: space.sm }}>
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        trackColor={{ true: c.accent, false: c.rule }}
      />
    </Row>
  );
}

export function ReaderSettingsSheet({ onClose }: { onClose: () => void }) {
  const { c, scheme } = useTheme();
  const { t } = useT();
  const s = useSettings();

  return (
    <Sheet title={t('reader.settings')} onClose={onClose}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
        {/* Live preview so the size slider has an immediate referent. */}
        <View
          style={{
            backgroundColor: c.surfaceAlt,
            borderRadius: radius.md,
            padding: space.lg,
            marginBottom: space.lg,
          }}
        >
          <AyahText
            text={PREVIEW}
            sizeIndex={s.arabicSizeIndex}
            selectable={false}
          />
        </View>

        <Text variant="caption" color="inkMuted">
          {t('reader.arabicSize')}
        </Text>
        <Row style={{ marginTop: space.sm, marginBottom: space.lg, gap: space.sm }}>
          {ARABIC_SIZES.map((size, i) => {
            const on = i === s.arabicSizeIndex;
            return (
              <Pressable
                key={size}
                accessibilityLabel={`${t('reader.arabicSize')} ${i + 1}`}
                accessibilityState={{ selected: on }}
                onPress={() => s.set('arabicSizeIndex', i)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: space.sm,
                  borderRadius: radius.sm,
                  backgroundColor: on ? c.accentSoft : c.surfaceAlt,
                }}
              >
                <Text variant="caption" color={on ? 'accent' : 'inkMuted'}>
                  {i + 1}
                </Text>
              </Pressable>
            );
          })}
        </Row>

        <SettingRow
          label={t('reader.translation')}
          value={s.showTranslation}
          onValueChange={(v) => s.set('showTranslation', v)}
        />
        <SettingRow
          label={t('reader.transliteration')}
          value={s.showTransliteration}
          onValueChange={(v) => s.set('showTransliteration', v)}
        />
        <SettingRow
          label={t('reader.tajweed')}
          value={s.showTajweed}
          onValueChange={(v) => s.set('showTajweed', v)}
        />

        {s.showTajweed && (
          <View style={{ marginTop: space.md, gap: space.sm }}>
            {RULES.map((rule) => {
              const on = s.visibleTajweedRules.includes(rule);
              return (
                <Pressable
                  key={rule}
                  accessibilityLabel={t(`tajweed.${rule}` as TranslationKey)}
                  accessibilityState={{ selected: on }}
                  onPress={() => s.toggleRule(rule)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                    paddingVertical: space.sm,
                  }}
                >
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      backgroundColor: on ? TAJWEED_COLORS[rule][scheme] : 'transparent',
                      borderWidth: on ? 0 : 2,
                      borderColor: c.rule,
                    }}
                  />
                  <Text variant="body" style={{ flex: 1 }}>
                    {t(`tajweed.${rule}` as TranslationKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Sheet>
  );
}
