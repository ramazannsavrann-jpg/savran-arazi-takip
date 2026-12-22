import { lang, langName, LANGS, tr, type Lang } from '@savran/i18n';
import { legalPath } from '@savran/shared';
import {
  clearLocalSession,
  deleteMyAccount,
  getAccountDeletionInfo,
  hasAppleSignIn,
  type AccountDeletionInfo,
} from '@savran/supabase-client';
import { useEffect, useState } from 'react';
import { changeLanguage } from './language';
import { getSupabase } from './supabase';

/** arazi.aisaasavran.com/hesap-sil — Google Play'in istediği web silme sayfası (giriş gerekmeden açılır; KARARLAR 75). */
export function DeleteAccountPage({
  signedIn,
  onSignIn,
  onDeleted,
}: {
  signedIn: boolean;
  onSignIn: () => void;
  onDeleted: () => void;
}) {
  const t = tr.deleteAccount;
  const [done, setDone] = useState<{ apple: boolean } | null>(null);
  return (
    <main>
      <header className="band">
        <p className="band-label brand">
          <img src="/logo.png" alt="" width={28} height={28} />
          {tr.appName}
        </p>
        <h1>{t.webTitle}</h1>
      </header>
      <div className="wrap">
        {done ? (
          <div className="notice info" role="status">
            {t.done}
            {done.apple ? ` ${t.appleManual}` : ''}
          </div>
        ) : (
          <>
            <p>{t.webIntro}</p>
            <div className="card">
              <p>{t.webDeleted}</p>
              <p>{t.webKept}</p>
              <p>{t.webWhen}</p>
            </div>
            {signedIn ? (
              <DeleteForm
                onDone={(apple) => {
                  setDone({ apple });
                  onDeleted();
                  void clearLocalSession(getSupabase());
                }}
              />
            ) : (
              <>
                <button type="button" className="big primary" onClick={onSignIn}>
                  {t.webSignIn}
                </button>
                <p className="field-hint">{t.webForgot}</p>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function DeleteForm({ onDone }: { onDone: (apple: boolean) => void }) {
  const t = tr.deleteAccount;
  const [info, setInfo] = useState<AccountDeletionInfo | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    getAccountDeletionInfo(getSupabase())
      .then(setInfo)
      .catch(() => setError(t.errors.network));
  }, [t]);
  const dealer = info?.dealerName ?? '';
  const remove = async () => {
    setError(null);
    setBusy(true);
    const { data } = await getSupabase().auth.getSession();
    const r = await deleteMyAccount(getSupabase(), info?.kind === 'owner' ? name : undefined);
    setBusy(false);
    if (!r.ok) return setError(t.errors[r.error]);
    onDone(hasAppleSignIn(data.session?.user));
  };
  return (
    <>
      {error ? (
        <div className="notice error" role="alert">
          {error}
        </div>
      ) : null}
      {info?.kind === 'admin' ? <div className="notice info">{t.admin}</div> : null}
      {info && info.kind !== 'admin' ? (
        <>
          <div className="notice error">
            {info.successor
              ? t.transfer(dealer, info.successor)
              : info.kind === 'owner'
                ? t.owner(dealer)
                : info.kind === 'employee'
                  ? t.employee(dealer)
                  : t.farmer}{' '}
            {t.irreversible}
          </div>
          {info.storeRenews ? <div className="notice info">{t.storeRenews}</div> : null}
          {info.kind === 'owner' ? (
            <label className="field">
              {t.confirmLabel(dealer)}
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            </label>
          ) : null}
          <button
            type="button"
            className="big secondary cancel"
            disabled={busy || (info.kind === 'owner' && !name.trim())}
            onClick={() => void remove()}
          >
            {busy ? tr.common.loading : t.yes}
          </button>
        </>
      ) : null}
    </>
  );
}

/** Sayfa altı bağlantıları. */
export function LegalFooter() {
  const t = tr.deleteAccount;
  return (
    <footer className="legal-links">
      <label>
        <span className="sr-only">{tr.language.title}</span>
        <select value={lang()} onChange={(e) => changeLanguage(e.target.value as Lang)}>
          {LANGS.map((l) => (
            <option key={l} value={l}>
              {langName(l)}
            </option>
          ))}
        </select>
      </label>
      <a href={legalPath('support', lang())}>{tr.legal.support}</a>
      <a href={legalPath('privacy', lang())}>{tr.legal.privacy}</a>
      {lang() === 'tr' ? <a href="/kvkk">{tr.legal.kvkk}</a> : null}
      <a href={legalPath('terms', lang())}>{tr.legal.terms}</a>
      <a href="/hesap-sil">{t.title}</a>
    </footer>
  );
}
