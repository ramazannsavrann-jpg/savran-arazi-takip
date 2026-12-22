import { tr } from '@savran/i18n';
import { leaveDealer, signOut } from '@savran/supabase-client';
import { unregisterPush } from '@/lib/push';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useAuth, useMyDealer } from '@/lib/auth';
import { dealerErrorText } from '@/lib/messages';
import { Notice, TextLink } from './form';
import { LegalLinks } from './LegalLinks';
import { getSupabase } from '@/lib/supabase';
import { BigButton } from './ui';
import { SwitchScreenButton } from './RoleSwitch';

/**
 * Diğer / Profil altında: giriş yapan kişi, üye no, "Çiftçi/Bayi ekranına geç", "Çıkış yap".
 * Bayi rolündeki çalışana "Bayiden ayrıl" (onaylı; sahipte görünmez — KARARLAR 73).
 */
export function AccountPanel({ dealerRole = false }: { dealerRole?: boolean }) {
  const { session, profile, role } = useAuth();
  const { membership, reload } = useMyDealer();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canLeave = dealerRole && !!membership && membership.role !== 'owner';
  const leave = async () => {
    setError(null);
    const r = await leaveDealer(getSupabase());
    if (!r.ok) return setError(dealerErrorText(r.error));
    setConfirmLeave(false);
    reload();
    router.replace('/');
  };
  const name = profile?.fullName || session?.user.email || '';
  return (
    <View style={{ gap: 16 }}>
      <View style={s.card}>
        <Text style={s.name}>{tr.auth.signedInAs(name)}</Text>
        {profile ? <Text style={s.meta}>{tr.auth.memberNo(profile.memberNo)}</Text> : null}
        {session?.user.email && profile?.fullName ? <Text style={s.meta}>{session.user.email}</Text> : null}
      </View>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {canLeave && membership ? (
        confirmLeave ? (
          <View style={{ gap: 10 }}>
            <Notice kind="error">{tr.dealer.leaveConfirm(membership.dealerName)}</Notice>
            <BigButton title={tr.dealer.leaveYes} onPress={leave} />
            <BigButton variant="cancel" title={tr.dealer.cancel} onPress={() => setConfirmLeave(false)} />
          </View>
        ) : (
          <BigButton variant="cancel" title={tr.dealer.leave} onPress={() => setConfirmLeave(true)} />
        )
      ) : null}
      {/* "Rol değiştir" yerine gidilecek ekran (KARARLAR 86). Çiftçide yalnız bayi kaydı olana görünür (çalışan daveti Planlarım'daki kartla gelir). */}
      {role === 'dealer' ? <SwitchScreenButton to="farmer" /> : null}
      {role === 'farmer' && membership ? <SwitchScreenButton to="dealer" /> : null}
      <BigButton
        variant="secondary"
        title={tr.auth.signOut}
        onPress={async () => {
          await unregisterPush(); // bu cihaz artık bu hesaba bildirim almaz
          await signOut(getSupabase());
          router.replace('/');
        }}
      />
      <LegalLinks />
      {session ? (
        <TextLink danger title={tr.deleteAccount.title} onPress={() => router.push('/delete-account')} />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 4,
  },
  name: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
