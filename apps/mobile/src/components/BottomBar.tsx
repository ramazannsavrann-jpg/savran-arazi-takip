import { colors, fontFamily, shadow } from '@savran/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type BarItem = {
  key: string;
  label: string;
  icon: IconName;
  onPress: () => void;
  selected?: boolean;
  /** Ortadaki büyük eylem düğmesi (bayide "+ Yeni plan"). */
  primary?: boolean;
};

/**
 * Alt menü (KARARLAR 56): simge + yazı, seçili olan mavi zeminli hap; isteğe bağlı ortada büyük eylem düğmesi.
 * Material 3 / NN/g: ana bölümler hep görünür, başparmakla ulaşılır.
 */
export function BottomBar({ items }: { items: BarItem[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {items.map((it) =>
        it.primary ? (
          <Pressable
            key={it.key}
            accessibilityRole="button"
            accessibilityLabel={it.label}
            onPress={it.onPress}
            style={({ pressed }) => [s.item, pressed && { opacity: 0.8 }]}
          >
            <View style={s.primary}>
              <Icon name={it.icon} size={30} color={colors.white} strokeWidth={2.4} />
            </View>
            <Text
              style={[s.label, s.primaryLabel]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {it.label}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            key={it.key}
            accessibilityRole="tab"
            accessibilityLabel={it.label}
            accessibilityState={{ selected: !!it.selected }}
            onPress={it.onPress}
            style={({ pressed }) => [s.item, pressed && { opacity: 0.7 }]}
          >
            <View style={[s.pill, it.selected && s.pillOn]}>
              <Icon name={it.icon} size={24} color={it.selected ? colors.blue : colors.textSecondary} />
            </View>
            <Text
              style={[s.label, it.selected && s.labelOn]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {it.label}
            </Text>
          </Pressable>
        ),
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4, minHeight: 56 },
  pill: { paddingHorizontal: 18, paddingVertical: 4, borderRadius: 16 },
  pillOn: { backgroundColor: colors.blueSoft },
  label: { fontFamily, fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  labelOn: { color: colors.blue, fontWeight: '700' },
  primary: {
    width: 58,
    height: 58,
    marginTop: -26,
    borderRadius: 20,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowColor: colors.blue,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryLabel: { color: colors.blue, fontWeight: '700' },
});
