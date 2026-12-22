import { tr } from '@savran/i18n';
import {
  clearLocalSession,
  deleteMyAccount,
  deleteMyAccountWithApple,
  getAccountDeletionInfo,
  hasAppleSignIn,
  type AccountDeletionInfo,
} from '@savran/supabase-client';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FormScreen, Notice, TextField } from '@/components/form';
import { BigButton, Body } from '@/components/ui';
import { appleDeletionCode, isAppleSignInAvailable } from '@/lib/apple';
import { useAuth } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/**
 * Hesabım / Profil → Hesabımı sil (KARARLAR 75; mağaza zorunluluğu). Ne silinip ne kalacağı rolüne göre yazılır;
 * bayi sahibi bayi adını yazarak onaylar. Silme sunucuda, hemen ve geri alınamaz.
 */
export default function DeleteAccountScreen() {
  const { session, forgetRole } = useAuth();
  const [info, setInfo] = useState<AccountDeletionInfo | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  /** Apple'a sorulacak mı; kişi Apple penceresini kapatırsa bir daha sorulmaz. */
  const [askApple, setAskApple] = useState(false);
  const [appleLeft, setAppleLeft] = useState(false);
  const userId = session?.user.id;
  const apple = hasAppleSignIn(session?.user);
  const t = tr.deleteAccount;

  useEffect(() => {
    if (apple) void isAppleSignInAvailable().then(setAskApple);
  }, [apple]);
  useEffect(() => {
    if (!userId) return;
    getAccountDeletionInfo(getSupabase())
      .then(setInfo)
      .catch(() => setError(t.errors.network));
  }, [userId, t]);

  // Oturum "Tamam"a basınca temizlenir: hemen temizlenirse alttaki ekranlar giriş sayfasına yönlenip bu yazıyı kapatır.
  const finish = async () => {
    await forgetRole();
    await clearLocalSession(getSupabase());
    router.replace('/');
  };

  if (done)
    return (
      <FormScreen title={t.title}>
        <Notice kind="info">{t.done}</Notice>
        {appleLeft ? <Notice kind="info">{t.appleManual}</Notice> : null}
        <BigButton title={t.close} onPress={() => void finish()} />
      </FormScreen>
    );
  if (session === undefined) return null;
  if (!session) return <Redirect href="/" />;

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const remove = async () => {
    setError(null);
    setBusy(true);
    const code = askApple ? await appleDeletionCode() : null;
    if (code === 'cancelled') {
      setBusy(false);
      setAskApple(false);
      return setError(t.appleCancelled);
    }
    const confirm = info?.kind === 'owner' ? name : undefined;
    const r = code
      ? await deleteMyAccountWithApple(getSupabase(), code, confirm)
      : await deleteMyAccount(getSupabase(), confirm);
    setBusy(false);
    if (!r.ok) return setError(t.errors[r.error]);
    setAppleLeft(apple && !('appleRevoked' in r && r.appleRevoked));
    setDone(true);
  };
  const dealer = info?.dealerName ?? '';
  return (
    <FormScreen title={t.title} onBack={back}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!info && !error ? <Body>{tr.common.loading}</Body> : null}
      {info?.kind === 'admin' ? <Notice kind="info">{t.admin}</Notice> : null}
      {info && info.kind !== 'admin' ? (
        <>
          <Body>
            {info.successor
              ? t.transfer(dealer, info.successor)
              : info.kind === 'owner'
                ? t.owner(dealer)
                : info.kind === 'employee'
                  ? t.employee(dealer)
                  : t.farmer}
          </Body>
          {info.storeRenews ? <Notice kind="info">{t.storeRenews}</Notice> : null}
          {askApple ? <Notice kind="info">{t.appleAsk}</Notice> : null}
          <Notice kind="error">{t.irreversible}</Notice>
          {info.kind === 'owner' ? (
            <TextField
              label={t.confirmLabel(dealer)}
              value={name}
              onChangeText={setName}
              autoCorrect={false}
              autoCapitalize="words"
            />
          ) : null}
          <BigButton
            variant="cancel"
            title={t.yes}
            busy={busy}
            disabled={info.kind === 'owner' && !name.trim()}
            onPress={() => void remove()}
          />
          <BigButton variant="secondary" title={tr.common.cancel} onPress={back} />
        </>
      ) : null}
    </FormScreen>
  );
}
