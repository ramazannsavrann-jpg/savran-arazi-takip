import { tr } from '@savran/i18n';
import { isValidEmail, passwordProblem } from '@savran/shared';
import { signUpWithPassword } from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { EmailField, FormScreen, Notice, PasswordField, TextField, TextLink } from '@/components/form';
import { BigButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { errorText } from '@/lib/messages';
import { getSupabase } from '@/lib/supabase';

export default function SignUp() {
  const { session } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<{ name?: string; email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Redirect href="/" />;

  const submit = async () => {
    const pw = passwordProblem(password);
    const next = {
      name: fullName.trim().length >= 2 ? undefined : tr.auth.validation.nameEmpty,
      email: isValidEmail(email) ? undefined : tr.auth.validation.emailInvalid,
      password:
        pw === 'empty'
          ? tr.auth.validation.passwordEmpty
          : pw === 'too_short'
            ? tr.auth.validation.passwordTooShort
            : undefined,
    };
    setErrs(next);
    setError(null);
    if (next.name || next.email || next.password) return;
    setBusy(true);
    const r = await signUpWithPassword(getSupabase(), { fullName, email, password });
    setBusy(false);
    if (!r.ok) return setError(errorText(r.error));
    if (r.needsCode) router.replace({ pathname: '/auth/verify', params: { email } });
  };

  return (
    <FormScreen title={tr.auth.signUpTitle} subtitle={tr.auth.signUpSubtitle}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <TextField
        label={tr.auth.fullName}
        value={fullName}
        onChangeText={setFullName}
        error={errs.name}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
      />
      <EmailField value={email} onChangeText={setEmail} error={errs.email} />
      <PasswordField
        isNew
        value={password}
        onChangeText={setPassword}
        error={errs.password}
        onSubmitEditing={submit}
      />
      <BigButton title={tr.auth.signUp} onPress={submit} busy={busy} />
      <TextLink title={tr.auth.haveAccount} onPress={() => router.replace('/auth/sign-in')} />
    </FormScreen>
  );
}
