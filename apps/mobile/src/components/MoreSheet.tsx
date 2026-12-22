import { tr } from '@savran/i18n';
import { managesDealer, HOME_COUNTRY } from '@savran/shared';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router, type Href } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMyDealer } from '@/lib/auth';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Tile = {
  icon: IconName;
  label: string;
  href: Href;
  tab?: boolean;
  ownerOnly?: boolean;
  homeOnly?: boolean;
};

/**
 * Bayi "Diğer" paneli (KARARLAR 56): alt çubuktaki "Diğer"e dokununca alttan açılır; büyük simgeli kutular.
 * Boşluğa veya "Kapat"a dokununca kapanır. Buradan açılan ekrandan geri dönünce panel yeniden açılır (Ramazan, 2026-12-22).
 */
export function MoreSheet({
  visible,
  onClose,
  onOpenScreen,
}: {
  visible: boolean;
  onClose: () => void;
  /** Panelden alt menü dışında bir ekran açıldı (geri dönünce panel yeniden açılır). */
  onOpenScreen: () => void;
}) {
  const { membership } = useMyDealer();
  const insets = useSafeAreaInsets();
  const owner = managesDealer(membership?.role);
  // İlaç Bilgisi yalnız Türkiye'deki bayilerde (KARARLAR 84).
  const home = !membership || membership.country === HOME_COUNTRY;
  const m = tr.menu;
  const tiles: Tile[] = [
    { icon: 'map', label: m.map, href: '/dealer/map', tab: true },
    { icon: 'report', label: m.reports, href: '/reports' },
    { icon: 'ban', label: m.cancelled, href: '/plans/cancelled' },
    { icon: 'users', label: m.inactiveFarmers, href: '/farmers/inactive' },
    { icon: 'book', label: m.catalog, href: '/catalog' },
    { icon: 'drop', label: m.pesticides, href: '/pesticides', homeOnly: true },
    { icon: 'mix', label: m.fertMix, href: '/fertilizer-mix' },
    { icon: 'team', label: m.employees, href: '/dealer-employees', ownerOnly: true },
    { icon: 'shop', label: m.dealerInfo, href: '/dealer-info', ownerOnly: true },
    { icon: 'card', label: m.subscription, href: '/dealer-subscription' },
    // Ramazan (2026-12-14): Yazı boyutu ve Harita renkleri tek "Ayarlar" altında (KARARLAR 70).
    { icon: 'settings', label: m.settings, href: '/settings' },
    { icon: 'account', label: m.account, href: '/dealer/more', tab: true },
  ];
  const go = (t: Tile) => {
    onClose();
    if (t.tab) router.navigate(t.href);
    else {
      onOpenScreen();
      router.push(t.href);
    }
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.root}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={m.close} onPress={onClose} />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={s.grab} />
          <View style={s.head}>
            <Text style={s.title} accessibilityRole="header">
              {m.more}
            </Text>
            {/* Yardım başlıkta: küçük ekranda da kaydırmadan görünür (ISTEKLER 41). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={m.help}
              onPress={() => go({ icon: 'help', label: m.help, href: '/help' })}
              style={({ pressed }) => [s.help, pressed && { opacity: 0.7 }]}
            >
              <Icon name="help" size={24} color={colors.blue} />
              <Text style={s.helpText}>{m.help}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={m.close}
              onPress={onClose}
              hitSlop={8}
              style={s.close}
            >
              <Icon name="close" size={22} color={colors.text} />
            </Pressable>
          </View>
          {/* Küçük ekranda son satır taşmasın: kutular kayar. */}
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={s.grid}>
            {tiles
              .filter((t) => (!t.ownerOnly || owner) && (!t.homeOnly || home))
              .map((t) => (
                <Pressable
                  key={t.label}
                  accessibilityRole="button"
                  accessibilityLabel={t.label}
                  onPress={() => go(t)}
                  style={({ pressed }) => [s.tile, pressed && { opacity: 0.7 }]}
                >
                  <View style={s.iconBox}>
                    <Icon name={t.icon} size={26} color={colors.blue} />
                  </View>
                  <Text style={s.tileText} numberOfLines={3}>
                    {t.label}
                  </Text>
                </Pressable>
              ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.45)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: sizes.screenPadding,
    paddingTop: 10,
    maxHeight: '88%',
  },
  grab: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 14 },
  title: { flex: 1, fontFamily, fontSize: 21, fontWeight: '800', color: colors.text },
  help: {
    minHeight: sizes.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    marginRight: 12,
    borderRadius: 24,
    backgroundColor: colors.blueSoft,
  },
  helpText: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.blue },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    // 390 px genişlikte de üç sütun kalsın (31,5 + boşluklar taşıyor, iki sütuna düşüyordu).
    width: '31%',
    minHeight: 104,
    borderRadius: 18,
    backgroundColor: colors.page,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 12,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: { fontFamily, fontSize: 14, fontWeight: '700', color: colors.text, textAlign: 'center' },
});
