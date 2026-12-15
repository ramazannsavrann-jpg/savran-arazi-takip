import { tr } from '@savran/i18n';
import { normalizeMemberNo } from '@savran/shared';
import {
  addDealerEmployee,
  cancelInvitation,
  listDealerMembers,
  listPendingInvitations,
  removeDealerEmployee,
  type DealerMember,
  type PendingInvitation,
} from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { FormScreen, Notice, TextField, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLiveTable } from '@/lib/live';
import { dealerErrorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

/**
 * Sahip: çalışan listesi, üye numarasıyla DAVET (kişi uygulamada onaylar; KARARLAR 73), onay bekleyenler +
 * "Daveti geri al", çıkar (onaylı). Liste canlı güncellenir.
 */
export default function DealerEmployees() {
  const { session, membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [members, setMembers] = useState<DealerMember[] | null>(null);
  const [pending, setPending] = useState<PendingInvitation[]>([]);
  const [memberNo, setMemberNo] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!dealerId) return;
    listDealerMembers(getSupabase(), dealerId)
      .then(setMembers)
      .catch(() => setMessage({ kind: 'error', text: tr.dealer.errors.network }));
    listPendingInvitations(getSupabase(), dealerId)
      .then(setPending)
      .catch(() => setPending([]));
  }, [dealerId]);

  useEffect(load, [load]);
  // Başka cihazda (ör. web) yapılan ekleme/çıkarma da anında görünür.
  useLiveTable(dealerId && `calisanlar-${dealerId}`, 'dealer_members', `dealer_id=eq.${dealerId}`, load);
  // Çalışan daveti onaylayınca / reddedince liste kendiliğinden güncellenir.
  useLiveTable(dealerId && `davetler-${dealerId}`, 'dealer_invitations', `dealer_id=eq.${dealerId}`, load);

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership || membership.role !== 'owner') return <Redirect href="/dealer/more" />;

  const add = async () => {
    const no = normalizeMemberNo(memberNo);
    setFieldError(no ? null : tr.dealer.validation.memberNoInvalid);
    setMessage(null);
    if (!no || !dealerId) return;
    setBusy(true);
    const r = await addDealerEmployee(getSupabase(), dealerId, no);
    setBusy(false);
    if (!r.ok) return setMessage({ kind: 'error', text: dealerErrorText(r.error) });
    setMemberNo('');
    setMessage({ kind: 'info', text: tr.dealer.invited(r.memberNo) });
    load();
  };

  const remove = async (m: DealerMember) => {
    if (!dealerId) return;
    setConfirming(null);
    const r = await removeDealerEmployee(getSupabase(), dealerId, m.userId);
    if (!r.ok) return setMessage({ kind: 'error', text: dealerErrorText(r.error) });
    setMessage({ kind: 'info', text: tr.dealer.removed(m.fullName || tr.dealer.noName) });
    load();
  };

  const cancel = async (p: PendingInvitation) => {
    const r = await cancelInvitation(getSupabase(), p.id);
    if (!r.ok) return setMessage({ kind: 'error', text: dealerErrorText(r.error) });
    setMessage({ kind: 'info', text: tr.dealer.inviteCancelled });
    load();
  };

  return (
    <FormScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
      label={membership.dealerName}
      title={tr.dealer.employees}
      subtitle={tr.dealer.employeesHint}
    >
      {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
      <TextField
        label={tr.dealer.memberNo}
        placeholder={tr.dealer.memberNoPlaceholder}
        value={memberNo}
        onChangeText={setMemberNo}
        error={fieldError}
        autoCapitalize="characters"
        autoCorrect={false}
        onSubmitEditing={add}
      />
      <BigButton title={tr.dealer.addEmployee} onPress={add} busy={busy} />
      {pending.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text style={s.section}>{tr.dealer.pendingTitle}</Text>
          <Text style={s.meta}>{tr.dealer.pendingHint}</Text>
          {pending.map((p) => (
            <View key={p.id} style={s.card}>
              <Text style={s.name}>{tr.dealer.pendingRow(p.memberNo)}</Text>
              <TextLink title={tr.dealer.cancelInvite} onPress={() => cancel(p)} align="left" danger />
            </View>
          ))}
        </View>
      ) : null}
      {(members ?? []).map((m) => {
        const name = m.fullName || tr.dealer.noName;
        return (
          <View key={m.userId} style={s.card}>
            <Text style={s.name}>{name}</Text>
            <Text style={s.meta}>
              {m.role === 'owner' ? tr.dealer.owner : tr.dealer.employee}
              {m.memberNo ? ` · ${m.memberNo}` : ''}
            </Text>
            {m.role === 'employee' ? (
              confirming === m.userId ? (
                <View style={{ gap: 10, marginTop: 8 }}>
                  <Notice kind="error">{tr.dealer.removeConfirm(name)}</Notice>
                  <BigButton title={tr.dealer.removeYes} onPress={() => remove(m)} />
                  <BigButton variant="cancel" title={tr.dealer.cancel} onPress={() => setConfirming(null)} />
                </View>
              ) : (
                <TextLink title={tr.dealer.remove} onPress={() => setConfirming(m.userId)} align="left" />
              )
            ) : null}
          </View>
        );
      })}
    </FormScreen>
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
  section: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.text },
});
