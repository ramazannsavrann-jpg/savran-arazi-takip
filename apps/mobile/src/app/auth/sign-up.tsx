import { lang, tr } from '@savran/i18n';
import { isValidEmail, passwordProblem } from '@savran/shared';
import { signUpWithPassword } from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  EmailField,
  FormScreen,
  Notice,
  OrDivider,
  PasswordField,
  TextField,
  TextLink,
} from '@/components/form';
import { LegalLinks } from '@/components/LegalLinks';
import { BigButton, Body } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { AppleSignInButton } from '@/components/AppleSignInButton';
import { signInWithApple } from '@/lib/apple';
import { signInWithGoogle } from '@/lib/google';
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
  const [googleBusy, setGoogleBusy] = useState(false);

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
    const r = await signUpWithPassword(getSupabase(), { fullName, email, password, lang: lang() });
    setBusy(false);
    if (!r.ok) return setError(errorText(r.error));
    if (r.needsCode) router.replace({ pathname: '/auth/verify', params: { email } });
  };

  // Google ile ilk girişte hesap kendiliğinden açılır; kayıt ekranında da sunulur (Ramazan, 2026-12-09).
  const google = async () => {
    setError(null);
    setGoogleBusy(true);
    const r = await signInWithGoogle();
    setGoogleBusy(false);
    if (!r.ok) setError(errorText(r.error));
  };

  const apple = async () => {
    setError(null);
    setGoogleBusy(true);
    const r = await signInWithApple();
    setGoogleBusy(false);
    if (!r.ok) setError(errorText(r.error));
  };

  return (
    <FormScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/auth/sign-in'))}
      title={tr.auth.signUpTitle}
      subtitle={tr.auth.signUpSubtitle}
    >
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
      <BigButton title={tr.auth.signUp} onPress={submit} busy={busy} disabled={googleBusy} />
      <OrDivider />
      <AppleSignInButton mode="signUp" onPress={apple} disabled={busy || googleBusy} />
      <BigButton
        variant="secondary"
        title={tr.auth.googleSignUp}
        hint={tr.auth.googleSignUpHint}
        onPress={google}
        busy={googleBusy}
        disabled={busy}
      />
      <Body>{tr.legal.signUp}</Body>
      <LegalLinks />
      <TextLink title={tr.auth.haveAccount} onPress={() => router.replace('/auth/sign-in')} />
    </FormScreen>
  );
}
