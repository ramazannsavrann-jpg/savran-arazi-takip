import { tr } from '@savran/i18n';
import { normalizeOtp, passwordProblem } from '@savran/shared';
import { resetPasswordWithCode, sendPasswordResetCode } from '@savran/supabase-client';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { CodeField, FormScreen, Notice, PasswordField, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { errorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

/** Şifre yenileme: e-postadaki kod + yeni şifre. Başarılıysa kullanıcı giriş yapmış olur. */
export default function Reset() {
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<{ code?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!email) return <Redirect href="/auth/forgot" />;

  const submit = async () => {
    const token = normalizeOtp(code);
    const pw = passwordProblem(password);
    const next = {
      code: token ? undefined : tr.auth.validation.codeInvalid,
      password:
        pw === 'empty'
          ? tr.auth.validation.passwordEmpty
          : pw === 'too_short'
            ? tr.auth.validation.passwordTooShort
            : undefined,
    };
    setErrs(next);
    setError(null);
    if (!token || next.password) return;
    setBusy(true);
    const r = await resetPasswordWithCode(getSupabase(), email, token, password);
    setBusy(false);
    if (!r.ok) return setError(errorText(r.error));
    router.replace('/');
  };

  const resend = async () => {
    setError(null);
    const r = await sendPasswordResetCode(getSupabase(), email);
    if (r.ok) setInfo(tr.auth.codeResent);
    else setError(errorText(r.error));
  };

  return (
    <FormScreen title={tr.auth.resetTitle} subtitle={tr.auth.resetSubtitle(email)}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {info ? <Notice kind="info">{info}</Notice> : null}
      <CodeField value={code} onChangeText={setCode} error={errs.code} autoFocus />
      <PasswordField
        isNew
        value={password}
        onChangeText={setPassword}
        error={errs.password}
        onSubmitEditing={submit}
      />
      <BigButton title={tr.auth.savePassword} onPress={submit} busy={busy} />
      <Notice kind="info">{tr.auth.checkSpam}</Notice>
      <TextLink title={tr.auth.resendCode} onPress={resend} />
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
