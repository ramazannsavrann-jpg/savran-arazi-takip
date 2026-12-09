import { colors, fontFamily, sizes, typography } from '@savran/theme';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabBarRenderer = NonNullable<ComponentProps<typeof Tabs>['tabBar']>;
type TabBarProps = Parameters<TabBarRenderer>[0];

/** Lacivert alt menü; aktif öğe beyaz + açık mavi alt çizgi (TASARIM.md). */
export function NavyTabBar({ state, descriptors, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const descriptor = descriptors[route.key];
        const label = descriptor?.options.title ?? route.name;
        const focused = state.index === index;
        const onPress = () => {
          if (!focused) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            style={styles.item}
          >
            <Text style={[styles.label, { color: focused ? colors.white : colors.bandMuted }]}>{label}</Text>
            <View style={[styles.underline, focused && { backgroundColor: colors.lightBlue }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.navy,
    paddingTop: 6,
  },
  item: {
    flex: 1,
    minHeight: sizes.minTouch + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.tabLabel,
    fontFamily,
    fontSize: 15,
  },
  underline: {
    marginTop: 6,
    height: 3,
    width: 36,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
});
