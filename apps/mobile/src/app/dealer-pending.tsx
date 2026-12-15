import { tr } from '@savran/i18n';
import { isValidPhone } from '@savran/shared';
import { applyForDealer, type DealerKind } from '@savran/supabase-client';
import { colors, fontFamily } from '@savran/theme';
import { Chip, Chips } from '@/components/Chip';
import { Text } from '@/components/Text';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { AccountPanel } from '@/components/AccountPanel';
import { InvitationCards } from '@/components/InvitationCards';
import { FormScreen, Notice, TextField } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth, useMyDealer } from '@/lib/auth';
import { useLiveTable } from '@/lib/live';
import { dealerErrorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

/**
 * Bayi rolü, onaylı bayi yok:
 *  - üyelik yoksa → bayi başvuru formu (+ çalışanlar için üye numarası bilgisi)
 *  - başvuru inceleniyorsa → bilgi ekranı; onaylanınca kendiliğinden bayi menüsüne geçer (canlı)
 */
export default function DealerPending() {
  const { profile } = useAuth();
  const { session, membership, reload } = useMyDealer();

  // Yönetici onaylayınca (Realtime) ekran kendiliğinden bayi menüsüne geçer.
  const dealerId = membership?.dealerId;
  useLiveTable(dealerId && `bayi-durum-${dealerId}`, 'dealers', `id=eq.${dealerId}`, reload);
  // Bayi sahibi bu kişiyi çalışan olarak ekleyince ekran kendiliğinden bayi menüsüne geçer
  // (önceden uygulamayı kapatıp açmak gerekiyordu — müşteri gibi uçtan uca kontrolde bulundu).
  const userId = session?.user.id;
  useLiveTable(
    userId && !dealerId ? `uyelik-${userId}` : undefined,
    'dealer_members',
    `user_id=eq.${userId}`,
    reload,
  );

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (membership && membership.dealerStatus !== 'pending' && membership.dealerStatus !== 'rejected') {
    return <Redirect href="/dealer/plans" />;
  }

  if (membership?.dealerStatus === 'pending') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <TopBand label={tr.appName} title={tr.dealerPending.reviewTitle} />
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
          <Notice kind="info">{tr.dealerPending.reviewBody(membership.dealerName)}</Notice>
          <BigButton title={tr.dealerPending.retry} onPress={reload} />
          <AccountPanel />
        </ScrollView>
      </View>
    );
  }

  return <ApplyForm memberNo={profile?.memberNo} onApplied={reload} />;
}

function ApplyForm({ memberNo, onApplied }: { memberNo?: string; onApplied: () => void }) {
  const [kind, setKind] = useState<DealerKind>('dealer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [errs, setErrs] = useState<{ name?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next = {
      name: name.trim().length >= 2 ? undefined : tr.dealer.validation.nameRequired,
      phone: isValidPhone(phone) ? undefined : tr.dealer.validation.phoneInvalid,
    };
    setErrs(next);
    setError(null);
    if (next.name || next.phone) return;
    setBusy(true);
    const r = await applyForDealer(getSupabase(), { name, phone, city, district, kind });
    setBusy(false);
    if (!r.ok) return setError(dealerErrorText(r.error));
    onApplied();
  };

  return (
    <FormScreen title={tr.dealerPending.title} subtitle={tr.dealerPending.body}>
      <InvitationCards onAccepted={onApplied} />
      {memberNo ? <Notice kind="info">{tr.dealerPending.employeeHint(memberNo)}</Notice> : null}
      {error ? <Notice kind="error">{error}</Notice> : null}
      <Text style={{ fontFamily, fontSize: 17, fontWeight: '700', color: colors.text }}>
        {tr.dealer.kindQuestion}
      </Text>
      <Chips style={{ alignSelf: 'stretch' }}>
        {(['dealer', 'consultant'] as const).map((k) => (
          <Chip
            key={k}
            label={tr.dealer.kinds[k]}
            on={kind === k}
            onPress={() => setKind(k)}
            style={{ flexBasis: '48%', flexGrow: 1 }}
          />
        ))}
      </Chips>
      <TextField
        label={kind === 'consultant' ? tr.dealer.consultantName : tr.dealer.name}
        value={name}
        onChangeText={setName}
        error={errs.name}
        autoCapitalize="words"
      />
      <TextField
        label={kind === 'consultant' ? tr.dealer.consultantPhone : tr.dealer.phone}
        value={phone}
        onChangeText={setPhone}
        error={errs.phone}
        placeholder={tr.dealer.phonePlaceholder}
        keyboardType="phone-pad"
        inputMode="tel"
        autoComplete="tel"
      />
      <TextField label={tr.dealer.city} value={city} onChangeText={setCity} autoCapitalize="words" />
      <TextField
        label={tr.dealer.district}
        value={district}
        onChangeText={setDistrict}
        autoCapitalize="words"
      />
      <BigButton title={tr.dealer.apply} onPress={submit} busy={busy} />
      <AccountPanel />
    </FormScreen>
  );
}
