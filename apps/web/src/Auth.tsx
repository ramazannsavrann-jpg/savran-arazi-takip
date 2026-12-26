import { lang, tr } from '@savran/i18n';
import { isValidEmail, normalizeOtp, passwordProblem } from '@savran/shared';
import {
  resendSignUpCode,
  resetPasswordWithCode,
  sendPasswordResetCode,
  signInWithPassword,
  signUpWithPassword,
  startGoogleSignIn,
  verifySignUpCode,
} from '@savran/supabase-client';
import { useEffect, useId, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { LegalFooter } from './DeleteAccount';
import { landingPath } from './landing-text';
import { landingLang } from './landing-route';
import { getSupabase } from './supabase';

type Step =
  | { name: 'signIn' }
  | { name: 'signUp' }
  | { name: 'verify'; email: string }
  | { name: 'forgot'; email: string }
  | { name: 'reset'; email: string };

type ErrorKey = keyof typeof tr.auth.errors;
const errorText = (k: string) =>
  k in tr.auth.errors ? tr.auth.errors[k as ErrorKey] : tr.auth.errors.unknown;

function passwordMessage(pw: string): string | undefined {
  const p = passwordProblem(pw);
  if (p === 'empty') return tr.auth.validation.passwordEmpty;
  if (p === 'too_short') return tr.auth.validation.passwordTooShort;
  return undefined;
}

/** Web bayi girişi: mobil ile aynı akış ve aynı ortak fonksiyonlar (@savran/supabase-client). */
export function AuthScreens({ start = 'signIn' }: { start?: 'signIn' | 'signUp' }) {
  const [step, setStep] = useState<Step>(start === 'signUp' ? { name: 'signUp' } : { name: 'signIn' });
  // Tanıtımın ortasından gelince giriş formu yarıdan başlamasın.
  // Süslü parantez şart: yeni Chrome'da scrollTo değer döndürür, React onu temizlik işlevi sanıp çöker.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  switch (step.name) {
    case 'signIn':
      return <SignIn go={setStep} />;
    case 'signUp':
      return <SignUp go={setStep} />;
    case 'verify':
      return <Verify email={step.email} go={setStep} />;
    case 'forgot':
      return <Forgot initialEmail={step.email} go={setStep} />;
    case 'reset':
      return <Reset email={step.email} go={setStep} />;
  }
}

type Go = (s: Step) => void;

/** Google'dan dönülecek adres: izinli liste kök adresi içerir, dil sayfalarını (/en/ …) içermez. */
const returnUrl = () => window.location.origin + (landingLang() ? '/' : window.location.pathname);

function Shell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main>
      <header className="band">
        <p className="band-label brand">
          <a href={landingPath(lang())}>
            <img src="/logo.png" alt="" width={36} height={36} />
            {tr.appName}
          </a>
        </p>
        <h1>{title}</h1>
        {subtitle ? <p className="sub">{subtitle}</p> : null}
      </header>
      <div className="wrap">
        {children}
        <LegalFooter />
      </div>
    </main>
  );
}

function Field({
  label,
  error,
  hint,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      {label}
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={`${id}-msg`} {...input} />
      {error ? (
        <span id={`${id}-msg`} className="field-error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-msg`} className="field-hint">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

function PasswordInput(props: {
  value: string;
  onChange: (v: string) => void;
  isNew?: boolean;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <Field
        label={props.isNew ? tr.auth.newPassword : tr.auth.password}
        type={visible ? 'text' : 'password'}
        autoComplete={props.isNew ? 'new-password' : 'current-password'}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        error={props.error}
        hint={props.isNew ? tr.auth.passwordHint : undefined}
      />
      <button type="button" className="link left" onClick={() => setVisible((v) => !v)}>
        {visible ? tr.auth.hidePassword : tr.auth.showPassword}
      </button>
    </>
  );
}

function Notice({ kind, children }: { kind: 'error' | 'info'; children: ReactNode }) {
  return (
    <div className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button type="submit" className="big primary" disabled={busy} aria-busy={busy}>
      {busy ? tr.common.loading : children}
    </button>
  );
}

function SignIn({ go }: { go: Go }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = {
      email: isValidEmail(email) ? undefined : tr.auth.validation.emailInvalid,
      password: password ? undefined : tr.auth.validation.passwordEmpty,
    };
    setErrs(next);
    setError(null);
    if (next.email || next.password) return;
    setBusy(true);
    const r = await signInWithPassword(getSupabase(), email, password);
    setBusy(false);
    if (r.ok) return;
    if (r.error === 'email_not_confirmed') {
      await resendSignUpCode(getSupabase(), email);
      return go({ name: 'verify', email });
    }
    setError(errorText(r.error));
  };

  const google = async () => {
    setError(null);
    const r = await startGoogleSignIn(getSupabase(), returnUrl(), {
      skipBrowserRedirect: false,
    });
    if (!r.ok) setError(errorText(r.error));
  };

  return (
    <Shell title={tr.auth.dealerTitle} subtitle={tr.web.intro.lead}>
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <Field
          label={tr.auth.email}
          type="email"
          autoComplete="email"
          placeholder={tr.auth.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errs.email}
        />
        <PasswordInput value={password} onChange={setPassword} error={errs.password} />
        <Submit busy={busy}>{tr.auth.signIn}</Submit>
      </form>
      <button type="button" className="link" onClick={() => go({ name: 'forgot', email })}>
        {tr.auth.forgot}
      </button>
      <div className="divider">{tr.auth.or}</div>
      <button type="button" className="big secondary" onClick={google}>
        {tr.auth.google}
      </button>
      <div className="no-account">
        <strong>{tr.auth.noAccount}</strong>
        <button type="button" className="big" onClick={() => go({ name: 'signUp' })}>
          {tr.auth.signUp}
        </button>
      </div>
    </Shell>
  );
}

function SignUp({ go }: { go: Go }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<{ name?: string; email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = {
      name: fullName.trim().length >= 2 ? undefined : tr.auth.validation.nameEmpty,
      email: isValidEmail(email) ? undefined : tr.auth.validation.emailInvalid,
      password: passwordMessage(password),
    };
    setErrs(next);
    setError(null);
    if (next.name || next.email || next.password) return;
    setBusy(true);
    const r = await signUpWithPassword(getSupabase(), { fullName, email, password, lang: lang() });
    setBusy(false);
    if (!r.ok) return setError(errorText(r.error));
    if (r.needsCode) go({ name: 'verify', email });
  };

  // Google ile ilk girişte hesap kendiliğinden açılır; kayıt ekranında da sunulur (Ramazan, 2026-12-09).
  const google = async () => {
    setError(null);
    const r = await startGoogleSignIn(getSupabase(), returnUrl(), {
      skipBrowserRedirect: false,
    });
    if (!r.ok) setError(errorText(r.error));
  };

  return (
    <Shell title={tr.auth.signUpTitle} subtitle={tr.auth.signUpSubtitle}>
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <Field
          label={tr.auth.fullName}
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errs.name}
        />
        <Field
          label={tr.auth.email}
          type="email"
          autoComplete="email"
          placeholder={tr.auth.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errs.email}
        />
        <PasswordInput isNew value={password} onChange={setPassword} error={errs.password} />
        <Submit busy={busy}>{tr.auth.signUp}</Submit>
      </form>
      <div className="divider">{tr.auth.or}</div>
      <button type="button" className="big secondary" onClick={google}>
        {tr.auth.googleSignUp}
      </button>
      <p className="field-hint">{tr.auth.googleSignUpHint}</p>
      <p className="field-hint">{tr.legal.signUp}</p>
      <button type="button" className="link" onClick={() => go({ name: 'signIn' })}>
        {tr.auth.haveAccount}
      </button>
    </Shell>
  );
}

function CodeInput({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <Field
      label={tr.auth.code}
      className="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={7}
      placeholder={tr.auth.codePlaceholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      autoFocus
    />
  );
}

function Verify({ email, go }: { email: string; go: Go }) {
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const token = normalizeOtp(code);
    setCodeError(token ? undefined : tr.auth.validation.codeInvalid);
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
    <Shell title={tr.auth.verifyTitle} subtitle={tr.auth.verifySubtitle(email)}>
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        {info ? <Notice kind="info">{info}</Notice> : null}
        <CodeInput value={code} onChange={setCode} error={codeError} />
        <Submit busy={busy}>{tr.auth.verify}</Submit>
      </form>
      <Notice kind="info">{tr.auth.checkSpam}</Notice>
      <button type="button" className="link" onClick={resend}>
        {tr.auth.resendCode}
      </button>
      <button type="button" className="link" onClick={() => go({ name: 'signIn' })}>
        {tr.common.back}
      </button>
    </Shell>
  );
}

function Forgot({ initialEmail, go }: { initialEmail: string; go: Go }) {
  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const valid = isValidEmail(email);
    setEmailError(valid ? undefined : tr.auth.validation.emailInvalid);
    setError(null);
    if (!valid) return;
    setBusy(true);
    const r = await sendPasswordResetCode(getSupabase(), email);
    setBusy(false);
    if (!r.ok) return setError(errorText(r.error));
    go({ name: 'reset', email });
  };

  return (
    <Shell title={tr.auth.forgotTitle} subtitle={tr.auth.forgotSubtitle}>
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <Field
          label={tr.auth.email}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
        />
        <Submit busy={busy}>{tr.auth.sendCode}</Submit>
      </form>
      <button type="button" className="link" onClick={() => go({ name: 'signIn' })}>
        {tr.common.back}
      </button>
    </Shell>
  );
}

function Reset({ email, go }: { email: string; go: Go }) {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<{ code?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const token = normalizeOtp(code);
    const next = {
      code: token ? undefined : tr.auth.validation.codeInvalid,
      password: passwordMessage(password),
    };
    setErrs(next);
    setError(null);
    if (!token || next.password) return;
    setBusy(true);
    const r = await resetPasswordWithCode(getSupabase(), email, token, password);
    setBusy(false);
    if (!r.ok) setError(errorText(r.error));
  };

  const resend = async () => {
    setError(null);
    const r = await sendPasswordResetCode(getSupabase(), email);
    if (r.ok) setInfo(tr.auth.codeResent);
    else setError(errorText(r.error));
  };

  return (
    <Shell title={tr.auth.resetTitle} subtitle={tr.auth.resetSubtitle(email)}>
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        {info ? <Notice kind="info">{info}</Notice> : null}
        <CodeInput value={code} onChange={setCode} error={errs.code} />
        <PasswordInput isNew value={password} onChange={setPassword} error={errs.password} />
        <Submit busy={busy}>{tr.auth.savePassword}</Submit>
      </form>
      <Notice kind="info">{tr.auth.checkSpam}</Notice>
      <button type="button" className="link" onClick={resend}>
        {tr.auth.resendCode}
      </button>
      <button type="button" className="link" onClick={() => go({ name: 'forgot', email })}>
        {tr.common.back}
      </button>
    </Shell>
  );
}
