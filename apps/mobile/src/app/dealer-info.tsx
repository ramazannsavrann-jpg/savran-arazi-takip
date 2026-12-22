import { countryName, tr } from '@savran/i18n';
import { managesDealer, HOME_COUNTRY, isValidPhone } from '@savran/shared';
import { getDealerInfo, updateDealerInfo } from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FormScreen, Notice, TextField } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { dealerErrorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

/** Sahip: bayi adı, telefon, il, ilçe. */
export default function DealerInfoScreen() {
  const { session, membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const [form, setForm] = useState<{ name: string; phone: string; city: string; district: string } | null>(
    null,
  );
  const [errs, setErrs] = useState<{ name?: string; phone?: string }>({});
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dealerId) return;
    getDealerInfo(getSupabase(), dealerId).then((d) =>
      setForm({
        name: d?.name ?? '',
        phone: d?.phone ?? '',
        city: d?.city ?? '',
        district: d?.district ?? '',
      }),
    );
  }, [dealerId]);

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership || !managesDealer(membership.role)) return <Redirect href="/dealer/more" />;
  if (!form) return null;
  const abroad = membership.country !== HOME_COUNTRY;

  const set = (k: keyof typeof form) => (v: string) => setForm({ ...form, [k]: v });
  const save = async () => {
    const next = {
      name: form.name.trim().length >= 2 ? undefined : tr.dealer.validation.nameRequired,
      phone: isValidPhone(form.phone, membership.country)
        ? undefined
        : abroad
          ? tr.dealer.validation.phoneInvalidAbroad
          : tr.dealer.validation.phoneInvalid,
    };
    setErrs(next);
    setMessage(null);
    if (next.name || next.phone || !dealerId) return;
    setBusy(true);
    const r = await updateDealerInfo(getSupabase(), dealerId, {
      name: form.name,
      phone: form.phone.trim(),
      city: form.city.trim() || null,
      district: form.district.trim() || null,
    });
    setBusy(false);
    setMessage(
      r.ok ? { kind: 'info', text: tr.dealer.saved } : { kind: 'error', text: dealerErrorText(r.error) },
    );
  };

  return (
    <FormScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
      label={membership.dealerName}
      title={tr.dealer.info}
    >
      {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
      <TextField label={tr.dealer.infoName} value={form.name} onChangeText={set('name')} error={errs.name} />
      <TextField
        label={tr.dealer.infoPhone}
        value={form.phone}
        onChangeText={set('phone')}
        error={errs.phone}
        keyboardType="phone-pad"
        inputMode="tel"
      />
      <TextField
        label={abroad ? tr.dealer.cityAbroad : tr.dealer.city}
        value={form.city}
        onChangeText={set('city')}
      />
      <TextField
        label={abroad ? tr.dealer.districtAbroad : tr.dealer.district}
        value={form.district}
        onChangeText={set('district')}
      />
      {abroad ? (
        <Notice kind="info">{`${tr.dealer.country}: ${countryName(membership.country)}`}</Notice>
      ) : null}
      <BigButton title={tr.dealer.save} onPress={save} busy={busy} />
    </FormScreen>
  );
}
