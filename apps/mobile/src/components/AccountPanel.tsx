import { tr } from '@savran/i18n';
import { signOut } from '@savran/supabase-client';
import { unregisterPush } from '@/lib/push';
import { colors, fontFamily, sizes } from '@savran/theme';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useAuth } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { BigButton } from './ui';

/** Diğer / Profil altında: giriş yapan kişi, üye no, "Rol değiştir", "Çıkış yap". */
export function AccountPanel() {
  const { session, profile, forgetRole } = useAuth();
  const name = profile?.fullName || session?.user.email || '';
  return (
    <View style={{ gap: 16 }}>
      <View style={s.card}>
        <Text style={s.name}>{tr.auth.signedInAs(name)}</Text>
        {profile ? <Text style={s.meta}>{tr.auth.memberNo(profile.memberNo)}</Text> : null}
        {session?.user.email && profile?.fullName ? <Text style={s.meta}>{session.user.email}</Text> : null}
      </View>
      <BigButton
        variant="secondary"
        title={tr.roleSelect.changeRole}
        onPress={async () => {
          await forgetRole();
          router.replace('/');
        }}
      />
      <BigButton
        variant="secondary"
        title={tr.auth.signOut}
        onPress={async () => {
          await unregisterPush(); // bu cihaz artık bu hesaba bildirim almaz
          await signOut(getSupabase());
          router.replace('/');
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: sizes.cardBorder,
    borderColor: colors.navy,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 4,
  },
  name: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
