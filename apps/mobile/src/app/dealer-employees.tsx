import { tr } from '@savran/i18n';
import { managesDealer, normalizeMemberNo } from '@savran/shared';
import {
  addDealerEmployee,
  cancelInvitation,
  listDealerMembers,
  listPendingInvitations,
  removeDealerEmployee,
  setDealerPartner,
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

type Action = 'partner' | 'employee' | 'remove';
const QUESTIONS: Record<Action, { ask: (n: string) => string; yes: string; done: (n: string) => string }> = {
  partner: { ask: tr.dealer.makePartnerConfirm, yes: tr.dealer.makePartnerYes, done: tr.dealer.madePartner },
  employee: {
    ask: tr.dealer.makeEmployeeConfirm,
    yes: tr.dealer.makeEmployeeYes,
    done: tr.dealer.madeEmployee,
  },
  remove: { ask: tr.dealer.removeConfirm, yes: tr.dealer.removeYes, done: tr.dealer.removed },
};

/**
 * Sahip ve ortak: çalışan listesi, üye numarasıyla DAVET (kişi uygulamada onaylar; KARARLAR 73), onay bekleyenler +
 * "Daveti geri al", çıkar (onaylı); sahip "Ortak yap" / "Çalışana çevir" (KARARLAR 103). Liste canlı güncellenir.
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
  const [ask, setAsk] = useState<{ userId: string; action: Action } | null>(null);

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
  if (!membership || !managesDealer(membership.role)) return <Redirect href="/dealer/more" />;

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

  const owner = membership.role === 'owner';
  const act = async (m: DealerMember, action: Action) => {
    if (!dealerId) return;
    setBusy(true);
    const r =
      action === 'remove'
        ? await removeDealerEmployee(getSupabase(), dealerId, m.userId)
        : await setDealerPartner(getSupabase(), dealerId, m.userId, action === 'partner');
    setBusy(false);
    setAsk(null);
    if (!r.ok) return setMessage({ kind: 'error', text: dealerErrorText(r.error) });
    setMessage({ kind: 'info', text: QUESTIONS[action].done(m.fullName || tr.dealer.noName) });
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
              {tr.dealer[m.role]}
              {m.memberNo ? ` · ${m.memberNo}` : ''}
            </Text>
            {ask?.userId === m.userId ? (
              <View style={{ gap: 10, marginTop: 8 }}>
                <Notice kind={ask.action === 'partner' ? 'info' : 'error'}>
                  {QUESTIONS[ask.action].ask(name)}
                </Notice>
                <BigButton title={QUESTIONS[ask.action].yes} onPress={() => act(m, ask.action)} busy={busy} />
                <BigButton variant="cancel" title={tr.dealer.cancel} onPress={() => setAsk(null)} />
              </View>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 }}>
                {/* Ortak yapmak ve ortağa dokunmak yalnız asıl sahibin işi; sunucu da denetler. */}
                {owner && m.role !== 'owner' ? (
                  <TextLink
                    title={m.role === 'partner' ? tr.dealer.makeEmployee : tr.dealer.makePartner}
                    onPress={() =>
                      setAsk({ userId: m.userId, action: m.role === 'partner' ? 'employee' : 'partner' })
                    }
                    align="left"
                  />
                ) : null}
                {m.role === 'employee' || (owner && m.role === 'partner') ? (
                  <TextLink
                    title={tr.dealer.remove}
                    onPress={() => setAsk({ userId: m.userId, action: 'remove' })}
                    align="left"
                    danger
                  />
                ) : null}
              </View>
            )}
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
