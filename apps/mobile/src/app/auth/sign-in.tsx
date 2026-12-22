import { tr } from '@savran/i18n';
import { isValidEmail, passwordProblem } from '@savran/shared';
import { resendSignUpCode, signInWithPassword } from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { EmailField, FormScreen, Notice, OrDivider, PasswordField, TextLink } from '@/components/form';
import { AppleSignInButton } from '@/components/AppleSignInButton';
import { SignInRoleSwitch } from '@/components/RoleSwitch';
import { BigButton } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { signInWithApple } from '@/lib/apple';
import { signInWithGoogle } from '@/lib/google';
import { getSupabase } from '@/lib/supabase';
import { errorText } from '@/lib/messages';

export default function SignIn() {
  const { session, role, employee, forgetRole } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'password' | 'google' | 'apple' | null>(null);

  if (session) return <Redirect href="/" />;

  const submit = async () => {
    const pw = passwordProblem(password);
    const errs = {
      email: isValidEmail(email) ? undefined : tr.auth.validation.emailInvalid,
      password: pw === 'empty' ? tr.auth.validation.passwordEmpty : undefined,
    };
    setFieldErrors(errs);
    setError(null);
    if (errs.email || errs.password) return;
    setBusy('password');
    const r = await signInWithPassword(getSupabase(), email, password);
    setBusy(null);
    if (r.ok) return; // oturum değişince "/" doğru ekrana yönlendirir
    if (r.error === 'email_not_confirmed') {
      await resendSignUpCode(getSupabase(), email);
      router.push({ pathname: '/auth/verify', params: { email } });
      return;
    }
    setError(errorText(r.error));
  };

  const google = async () => {
    setError(null);
    setBusy('google');
    const r = await signInWithGoogle();
    setBusy(null);
    if (!r.ok) setError(errorText(r.error));
  };

  const apple = async () => {
    setError(null);
    setBusy('apple');
    const r = await signInWithApple();
    setBusy(null);
    if (!r.ok) setError(errorText(r.error));
  };

  return (
    <FormScreen
      onBack={async () => {
        // Geri: "Hoş geldiniz" (giriş türü seçimi).
        await forgetRole();
        router.replace('/');
      }}
      title={role === 'farmer' ? tr.auth.farmerTitle : employee ? tr.auth.employeeTitle : tr.auth.dealerTitle}
      subtitle={tr.auth.signInSubtitle}
    >
      {employee ? null : <SignInRoleSwitch role={role === 'farmer' ? 'farmer' : 'dealer'} />}
      {error ? <Notice kind="error">{error}</Notice> : null}
      <EmailField value={email} onChangeText={setEmail} error={fieldErrors.email} returnKeyType="next" />
      <PasswordField
        value={password}
        onChangeText={setPassword}
        error={fieldErrors.password}
        onSubmitEditing={submit}
      />
      <BigButton
        title={tr.auth.signIn}
        onPress={submit}
        busy={busy === 'password'}
        disabled={busy !== null}
      />
      <TextLink
        title={tr.auth.forgot}
        onPress={() => router.push({ pathname: '/auth/forgot', params: { email } })}
      />
      <OrDivider />
      <AppleSignInButton mode="signIn" onPress={apple} disabled={busy !== null} />
      <BigButton
        variant="secondary"
        title={tr.auth.google}
        onPress={google}
        busy={busy === 'google'}
        disabled={busy !== null}
      />
      <BigButton
        variant="secondary"
        title={tr.auth.signUp}
        hint={tr.auth.noAccount}
        onPress={() => router.push('/auth/sign-up')}
        disabled={busy !== null}
      />
    </FormScreen>
  );
}
