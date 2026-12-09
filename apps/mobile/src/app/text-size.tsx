import { tr } from '@savran/i18n';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Body, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { HOME } from '@/lib/routes';
import { TEXT_LEVELS, useTextSize } from '@/lib/text-size';

/** Yazı boyutu: Normal / Büyük / Çok büyük. Seçim anında uygulanır ve role göre bu telefonda saklanır. */
export default function TextSizeScreen() {
  const { level, setLevel } = useTextSize();
  const { role } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={tr.appName}
        title={tr.textSize.title}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace(HOME[role === 'farmer' ? 'farmer' : 'dealer'])
        }
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 14, paddingBottom: 48 }}>
        <Body>{tr.textSize.intro}</Body>
        {TEXT_LEVELS.map((l) => {
          const on = l === level;
          return (
            <Pressable
              key={l}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setLevel(l)}
              style={({ pressed }) => [s.option, on && s.optionOn, pressed && { opacity: 0.7 }]}
            >
              <View style={[s.dot, on && s.dotOn]} />
              <Text style={[s.optionText, on && { color: colors.navy }]}>{tr.textSize.levels[l]}</Text>
            </Pressable>
          );
        })}
        <View style={s.sample}>
          <Text style={s.sampleText}>{tr.textSize.sample}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  option: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    borderRadius: sizes.radius,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  optionOn: { borderColor: colors.blue, backgroundColor: colors.blueSoft },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.textSecondary },
  dotOn: { borderColor: colors.blue, backgroundColor: colors.blue },
  optionText: { fontFamily, fontSize: 20, fontWeight: '700', color: colors.text },
  sample: {
    padding: 18,
    borderRadius: sizes.radius,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sampleText: { fontFamily, fontSize: 18, color: colors.text },
});
