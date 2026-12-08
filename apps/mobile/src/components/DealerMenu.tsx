import { tr } from '@savran/i18n';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, usePathname, type Href } from 'expo-router';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMyDealer } from '@/lib/auth';
import { Icon, type IconName } from './Icon';
import logo from '../../assets/logo-sade.png';

/**
 * Bayi menüsü soldan açılır (Ramazan, 2026-12-09): üst banttaki "☰ Menü" ile açılır, ekranın tamamı içeriğe kalır.
 * Çiftçi tarafında alttaki 3 sekme kalır. Menü yalnız bayi sekme ekranlarında (DealerMenuProvider içinde) görünür.
 */
const Ctx = createContext<(() => void) | null>(null);

/** Bayi sekmelerinde menüyü açan işlev; bayi dışında null (üst bantta menü düğmesi çıkmaz). */
export function useDealerMenu() {
  return useContext(Ctx);
}

type Item = { icon: IconName; label: string; href: Href; ownerOnly?: boolean; match?: string };

export function DealerMenuProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const show = useMemo(() => () => setOpen(true), []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <DealerMenu visible={open} onClose={() => setOpen(false)} />
    </Ctx.Provider>
  );
}

function DealerMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { membership } = useMyDealer();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const owner = membership?.role === 'owner';
  const m = tr.menu;
  const items: Item[] = [
    { icon: 'plan', label: m.plans, href: '/dealer/plans', match: '/dealer/plans' },
    { icon: 'users', label: m.farmers, href: '/dealer/farmers', match: '/dealer/farmers' },
    { icon: 'pin', label: m.visits, href: '/dealer/visits', match: '/dealer/visits' },
    { icon: 'map', label: m.map, href: '/dealer/map', match: '/dealer/map' },
    { icon: 'ban', label: m.cancelled, href: '/plans/cancelled' },
    { icon: 'book', label: m.catalog, href: '/catalog' },
    { icon: 'team', label: m.employees, href: '/dealer-employees', ownerOnly: true },
    { icon: 'shop', label: m.dealerInfo, href: '/dealer-info', ownerOnly: true },
    { icon: 'card', label: m.subscription, href: '/dealer-subscription' },
    { icon: 'text', label: m.textSize, href: '/text-size' },
    { icon: 'account', label: m.account, href: '/dealer/more', match: '/dealer/more' },
  ];
  const go = (href: Href, tab: boolean) => {
    onClose();
    if (tab) router.navigate(href);
    else router.push(href);
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.root}>
        <View style={[s.panel, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
          <View style={s.head}>
            <Image source={logo} style={s.logo} accessibilityIgnoresInvertColors />
            <View style={{ flex: 1 }}>
              <Text style={s.dealer} numberOfLines={2}>
                {membership?.dealerName ?? tr.appName}
              </Text>
              <Text style={s.role}>{owner ? tr.dealer.owner : tr.dealer.employee}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={m.close}
              onPress={onClose}
              hitSlop={8}
              style={s.close}
            >
              <Icon name="close" color={colors.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 2, paddingBottom: 8 }}>
            {items
              .filter((i) => !i.ownerOnly || owner)
              .map((i) => {
                const on = !!i.match && path.startsWith(i.match);
                return (
                  <Pressable
                    key={i.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => go(i.href, !!i.match)}
                    style={({ pressed }) => [s.item, on && s.itemOn, pressed && { opacity: 0.7 }]}
                  >
                    <Icon name={i.icon} color={on ? colors.blue : colors.navy} />
                    <Text style={[s.itemText, on && { color: colors.blue, fontWeight: '800' }]}>
                      {i.label}
                    </Text>
                  </Pressable>
                );
              })}
          </ScrollView>
        </View>
        <Pressable style={{ flex: 1 }} accessibilityLabel={m.close} onPress={onClose} />
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(11,27,43,0.45)' },
  panel: {
    width: '82%',
    maxWidth: 340,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingBottom: 12 },
  logo: { width: 44, height: 44, borderRadius: 10 },
  dealer: { fontFamily, fontSize: 18, fontWeight: '800', color: colors.text },
  role: { fontFamily, fontSize: 15, color: colors.textSecondary },
  close: { width: sizes.minTouch, height: sizes.minTouch, alignItems: 'center', justifyContent: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 56,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  itemOn: { backgroundColor: '#E6F0FC' },
  itemText: { fontFamily, fontSize: 18, fontWeight: '600', color: colors.text },
});
