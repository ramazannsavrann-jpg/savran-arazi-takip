import { tr } from '@savran/i18n';
import { colors, fontFamily, sizes } from '@savran/theme';
import type { AppRole } from '@savran/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useAuth } from '@/lib/auth';
import { Icon } from './Icon';
import { BigButton } from './ui';

/** Seçili rolü bırakıp diğerine geçer ve "/" üzerinden doğru ekrana gider. */
export function useSwitchRole() {
  const { chooseRole } = useAuth();
  return async (to: AppRole) => {
    await chooseRole(to);
    router.replace('/');
  };
}

/**
 * Giriş ekranının en üstünde: yanlış rolü seçen kişi giriş yapmadan döner (Ramazan, 2026-12-19; KARARLAR 86).
 * Bayi seçiliyse "Çiftçi misiniz? → Çiftçi girişi", çiftçi seçiliyse "Bayi misiniz? → Bayi girişi".
 */
export function SignInRoleSwitch({ role }: { role: AppRole }) {
  const switchRole = useSwitchRole();
  const other: AppRole = role === 'dealer' ? 'farmer' : 'dealer';
  const t = tr.roleSelect;
  return (
    <View style={s.box}>
      <Icon name={other === 'farmer' ? 'leaf' : 'shop'} size={24} color={colors.blue} />
      <Text style={s.question}>{other === 'farmer' ? t.areYouFarmer : t.areYouDealer}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => switchRole(other)}
        style={({ pressed }) => [s.small, pressed && { opacity: 0.75 }]}
      >
        <Text style={s.smallText}>{other === 'farmer' ? t.toFarmerSignIn : t.toDealerSignIn}</Text>
      </Pressable>
    </View>
  );
}

/** Hesabım / Profil: gidilecek ekranın adıyla büyük mavi düğme ("Rol değiştir" yerine). */
export function SwitchScreenButton({ to }: { to: AppRole }) {
  const switchRole = useSwitchRole();
  const t = tr.roleSelect;
  return (
    <BigButton
      title={to === 'farmer' ? t.toFarmerScreen : t.toDealerScreen}
      hint={to === 'farmer' ? t.toFarmerScreenHint : t.toDealerScreenHint}
      icon={<Icon name={to === 'farmer' ? 'leaf' : 'shop'} size={28} color={colors.white} />}
      chevron
      onPress={() => switchRole(to)}
    />
  );
}

const s = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 2,
    borderColor: colors.blue,
    borderRadius: sizes.radius,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  question: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.text, flex: 1 },
  small: {
    backgroundColor: colors.blue,
    borderRadius: sizes.radius,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  smallText: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.white },
});
