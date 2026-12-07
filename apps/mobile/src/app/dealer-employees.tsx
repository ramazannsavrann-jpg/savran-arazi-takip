import { tr } from '@savran/i18n';
import { normalizeMemberNo } from '@savran/shared';
import {
  addDealerEmployee,
  listDealerMembers,
  removeDealerEmployee,
  type DealerMember,
} from '@savran/supabase-client';
import { colors, fontFamily, sizes } from '@savran/theme';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FormScreen, Notice, TextField, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { dealerErrorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

/** Sahip: çalışan listesi, üye numarasıyla ekle, çıkar (onaylı). Liste canlı güncellenir. */
export default function DealerEmployees() {
  const { session, membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [members, setMembers] = useState<DealerMember[] | null>(null);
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
  }, [dealerId]);

  useEffect(() => {
    if (!dealerId) return;
    load();
    // Başka cihazda (ör. web) yapılan ekleme/çıkarma da anında görünür.
    const channel = getSupabase()
      .channel(`calisanlar-${dealerId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dealer_members', filter: `dealer_id=eq.${dealerId}` },
        load,
      )
      .subscribe();
    return () => {
      void getSupabase().removeChannel(channel);
    };
  }, [dealerId, load]);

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
    setMessage({ kind: 'info', text: tr.dealer.added(r.fullName || r.memberNo) });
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

  return (
    <FormScreen label={membership.dealerName} title={tr.dealer.employees} subtitle={tr.dealer.employeesHint}>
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
                  <BigButton
                    variant="secondary"
                    title={tr.dealer.cancel}
                    onPress={() => setConfirming(null)}
                  />
                </View>
              ) : (
                <TextLink title={tr.dealer.remove} onPress={() => setConfirming(m.userId)} align="left" />
              )
            ) : null}
          </View>
        );
      })}
      <TextLink title={tr.common.back} onPress={() => router.replace('/dealer/more')} />
    </FormScreen>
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
