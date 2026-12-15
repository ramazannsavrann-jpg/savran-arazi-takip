import { tr } from '@savran/i18n';
import { listMyInvitations, respondInvitation, type MyInvitation } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Notice } from '@/components/form';
import { useAuth } from '@/lib/auth';
import { useLiveTable } from '@/lib/live';
import { dealerErrorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';
import { BigButton } from './ui';

/**
 * Çalışan daveti kartı (KARARLAR 73): "X sizi çalışan olarak eklemek istiyor" → Onayla / Reddet.
 * Bayi girişindeki başvuru ekranında ve çiftçinin Planlarım ekranında en üstte görünür; davet yoksa hiçbir şey çizmez.
 * onAccepted: onaylanınca (ör. bayi menüsüne geçiş).
 */
export function InvitationCards({ onAccepted }: { onAccepted?: () => void }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [items, setItems] = useState<MyInvitation[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  const load = useCallback(() => {
    if (!userId) return;
    listMyInvitations(getSupabase()).then(setItems);
  }, [userId]);
  useEffect(load, [load]);
  useLiveTable(userId && `davet-${userId}`, 'dealer_invitations', `user_id=eq.${userId}`, load);

  const respond = async (inv: MyInvitation, accept: boolean) => {
    setBusy(inv.id + accept);
    setMessage(null);
    const r = await respondInvitation(getSupabase(), inv.id, accept);
    setBusy(null);
    if (!r.ok) {
      setMessage({ kind: 'error', text: dealerErrorText(r.error) });
      load();
      return;
    }
    setMessage({ kind: 'info', text: accept ? tr.invite.accepted(inv.dealerName) : tr.invite.rejected });
    load();
    if (accept) onAccepted?.();
  };

  if (items.length === 0 && !message) return null;
  return (
    <View style={{ gap: 12 }}>
      {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
      {items.map((inv) => (
        <View key={inv.id} style={s.card}>
          <Text style={s.title}>{tr.invite.title(inv.dealerName)}</Text>
          <Text style={s.body}>{tr.invite.body}</Text>
          <BigButton
            title={tr.invite.accept}
            onPress={() => respond(inv, true)}
            busy={busy === inv.id + 'true'}
          />
          <BigButton
            variant="cancel"
            title={tr.invite.reject}
            onPress={() => respond(inv, false)}
            busy={busy === inv.id + 'false'}
          />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    borderLeftWidth: 5,
    borderLeftColor: colors.blue,
    padding: 18,
    gap: 12,
  },
  title: { fontFamily, fontSize: 20, fontWeight: '700', color: colors.text },
  body: { fontFamily, fontSize: 16, color: colors.textSecondary },
});
