import { tr } from '@savran/i18n';
import { normalizeOtp } from '@savran/shared';
import { resendSignUpCode, verifySignUpCode } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { CodeField, FormScreen, Notice, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { errorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

/** Kayıttan sonra: e-postaya gelen 6 haneli kod. */
export default function Verify() {
  const { session } = useAuth();
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Redirect href="/" />;
  if (!email) return <Redirect href="/auth/sign-in" />;

  const submit = async () => {
    const token = normalizeOtp(code);
    setCodeError(token ? null : tr.auth.validation.codeInvalid);
    setError(null);
    if (!token) return;
    setBusy(true);
    const r = await verifySignUpCode(getSupabase(), email, token);
    setBusy(false);
    if (!r.ok) setError(errorText(r.error));
  };

  const resend = async () => {
    setError(null);
    const r = await resendSignUpCode(getSupabase(), email);
    if (r.ok) setInfo(tr.auth.codeResent);
    else setError(errorText(r.error));
  };

  return (
    <FormScreen title={tr.auth.verifyTitle} subtitle={tr.auth.verifySubtitle(email)}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {info ? <Notice kind="info">{info}</Notice> : null}
      <CodeField value={code} onChangeText={setCode} error={codeError} onSubmitEditing={submit} autoFocus />
      <BigButton title={tr.auth.verify} onPress={submit} busy={busy} />
      <Notice kind="info">{tr.auth.checkSpam}</Notice>
      <TextLink title={tr.auth.resendCode} onPress={resend} />
      <TextLink title={tr.common.back} onPress={() => router.replace('/auth/sign-in')} />
    </FormScreen>
  );
}
