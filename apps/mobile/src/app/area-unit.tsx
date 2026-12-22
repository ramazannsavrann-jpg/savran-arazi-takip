import { tr } from '@savran/i18n';
import { AREA_UNITS } from '@savran/shared';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Body, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { HOME } from '@/lib/routes';
import { useLanguage } from '@/lib/language';

/** Alan birimi (KARARLAR 107): yalnız yurt dışında. Seçim anında uygulanır ve bu telefonda saklanır. */
export default function AreaUnitScreen() {
  const { unit, changeUnit, unitChoice } = useLanguage();
  const { role } = useAuth();
  if (!unitChoice) return <Redirect href="/" />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={tr.appName}
        title={tr.areaUnit.title}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace(HOME[role === 'farmer' ? 'farmer' : 'dealer'])
        }
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 14, paddingBottom: 48 }}>
        <Body>{tr.areaUnit.intro}</Body>
        {AREA_UNITS.map((l) => {
          const on = l === unit;
          return (
            <Pressable
              key={l}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => changeUnit(l)}
              style={({ pressed }) => [s.option, on && s.optionOn, pressed && { opacity: 0.7 }]}
            >
              <View style={[s.dot, on && s.dotOn]} />
              <Text style={[s.optionText, on && { color: colors.navy }]}>{tr.areaUnit.names[l]}</Text>
            </Pressable>
          );
        })}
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
});
