import { tr } from '@savran/i18n';
import { isValidEmail } from '@savran/shared';
import { sendPasswordResetCode } from '@savran/supabase-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { EmailField, FormScreen, Notice, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { errorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

export default function Forgot() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const valid = isValidEmail(email);
    setEmailError(valid ? null : tr.auth.validation.emailInvalid);
    setError(null);
    if (!valid) return;
    setBusy(true);
    const r = await sendPasswordResetCode(getSupabase(), email);
    setBusy(false);
    if (!r.ok) return setError(errorText(r.error));
    router.push({ pathname: '/auth/reset', params: { email } });
  };

  return (
    <FormScreen title={tr.auth.forgotTitle} subtitle={tr.auth.forgotSubtitle}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <EmailField value={email} onChangeText={setEmail} error={emailError} onSubmitEditing={submit} />
      <BigButton title={tr.auth.sendCode} onPress={submit} busy={busy} />
      <TextLink title={tr.common.back} onPress={() => router.back()} />
    </FormScreen>
  );
}
