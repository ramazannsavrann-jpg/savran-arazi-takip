/**
 * Giriş işlemleri — mobil (Android/iPhone) ve web aynı fonksiyonları kullanır.
 * Her fonksiyon { ok: true, ... } ya da { ok: false, error: AuthErrorKey } döner; ekran yalnız
 * tr.auth.errors[error] metnini gösterir.
 *
 * E-posta doğrulama ve şifre yenileme 6 haneli kodla yapılır (link yok): e-posta hangi cihazda
 * açılırsa açılsın kod uygulamaya/siteye yazılır.
 */
import { type DealerRole, authErrorKey, normalizeEmail, type AuthErrorKey } from '@savran/shared';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { isolatedClientFor } from './client';
import type { Database } from './database.types';

type Client = SupabaseClient<Database>;
export type AuthResult<T = object> = ({ ok: true } & T) | { ok: false; error: AuthErrorKey };

function fail(error: unknown): { ok: false; error: AuthErrorKey } {
  return { ok: false, error: authErrorKey(error as Parameters<typeof authErrorKey>[0]) };
}

async function guard<T extends object>(fn: () => Promise<AuthResult<T>>): Promise<AuthResult<T>> {
  try {
    return await fn();
  } catch (e) {
    return fail(e);
  }
}

export function signInWithPassword(client: Client, email: string, password: string) {
  return guard<{ session: Session }>(async () => {
    const { data, error } = await client.auth.signInWithPassword({ email: normalizeEmail(email), password });
    if (error || !data.session) return fail(error);
    return { ok: true, session: data.session };
  });
}

/** Kayıt. E-posta doğrulaması açıksa oturum gelmez; kullanıcıya kod ekranı gösterilir. */
export function signUpWithPassword(
  client: Client,
  input: { fullName: string; email: string; password: string; lang?: string },
) {
  return guard<{ needsCode: boolean }>(async () => {
    const { data, error } = await client.auth.signUp({
      email: normalizeEmail(input.email),
      password: input.password,
      options: { data: { full_name: input.fullName.trim(), ...(input.lang && { lang: input.lang }) } },
    });
    if (error) return fail(error);
    // Supabase, kayıtlı e-postayı sızdırmamak için hata yerine kimliksiz kullanıcı döndürebilir.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      return { ok: false, error: 'user_already_exists' };
    }
    return { ok: true, needsCode: !data.session };
  });
}

/** Bildirim ve kod e-postalarının dili hesapta saklanır (KARARLAR 105). Yazılamazsa bir sonraki açılışta yine denenir. */
export async function saveUserLang(client: Client, session: Session, lang: string): Promise<void> {
  if (session.user.user_metadata.lang === lang) return;
  await client.auth.updateUser({ data: { lang } }).catch(() => {});
}

export function verifySignUpCode(client: Client, email: string, code: string) {
  return guard<{ session: Session }>(async () => {
    const { data, error } = await client.auth.verifyOtp({
      email: normalizeEmail(email),
      token: code,
      type: 'email',
    });
    if (error || !data.session) return fail(error);
    return { ok: true, session: data.session };
  });
}

export function resendSignUpCode(client: Client, email: string) {
  return guard(async () => {
    const { error } = await client.auth.resend({ type: 'signup', email: normalizeEmail(email) });
    return error ? fail(error) : { ok: true };
  });
}

/** Şifre yenileme kodu gönderir. Hesap yoksa da "gönderildi" der (e-posta varlığı sızdırılmaz). */
export function sendPasswordResetCode(client: Client, email: string) {
  return guard(async () => {
    const { error } = await client.auth.resetPasswordForEmail(normalizeEmail(email));
    return error ? fail(error) : { ok: true };
  });
}

/**
 * Kod doğrulanır ve yeni şifre kaydedilir; asıl oturum ANCAK şifre kaydedildikten sonra açılır.
 * Ara adımlar geçici bir istemcide yapılır: aksi halde kod doğrulanınca ana ekran açılır, şifre
 * kaydı başarısız olsa bile kullanıcı içeride kalır ya da o arada yapılan "Çıkış" geri alınır.
 */
export function resetPasswordWithCode(client: Client, email: string, code: string, newPassword: string) {
  return guard(async () => {
    const temp = isolatedClientFor(client);
    if (!temp) throw new Error('resetPasswordWithCode: istemci createSupabase ile oluşturulmalı');
    const normalized = normalizeEmail(email);
    const verified = await temp.auth.verifyOtp({ email: normalized, token: code, type: 'recovery' });
    if (verified.error || !verified.data.session) return fail(verified.error);
    const updated = await temp.auth.updateUser({ password: newPassword });
    await temp.auth.signOut({ scope: 'local' });
    if (updated.error) return fail(updated.error);
    const signedIn = await client.auth.signInWithPassword({ email: normalized, password: newPassword });
    return signedIn.error ? fail(signedIn.error) : { ok: true };
  });
}

/**
 * Google girişi 1. adım: tarayıcıda açılacak adres. Mobilde skipBrowserRedirect ile adres alınır,
 * uygulama kendi tarayıcı oturumunu açar; webde Supabase sayfayı doğrudan yönlendirir.
 */
export function startGoogleSignIn(
  client: Client,
  redirectTo: string,
  opts: { skipBrowserRedirect: boolean },
) {
  return guard<{ url: string }>(async () => {
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: opts.skipBrowserRedirect,
        // Birden çok Google hesabı olan kişi hangisiyle gireceğini her seferinde seçer (Ramazan, 2026-12-23).
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error || !data.url) return fail(error);
    return { ok: true, url: data.url };
  });
}

/** Google girişi 2. adım (mobil): geri dönüş adresindeki kod oturuma çevrilir (PKCE). */
export function completeOAuthRedirect(client: Client, callbackUrl: string) {
  return guard<{ session: Session }>(async () => {
    const url = new URL(callbackUrl);
    const params = new URLSearchParams(url.search);
    new URLSearchParams(url.hash.replace(/^#/, '')).forEach((v, k) => params.set(k, v));
    const code = params.get('code');
    if (!code) return { ok: false, error: params.get('error') ? 'unknown' : 'code_invalid' };
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.session) return fail(error);
    return { ok: true, session: data.session };
  });
}

export function signOut(client: Client) {
  return guard(async () => {
    const { error } = await client.auth.signOut();
    return error ? fail(error) : { ok: true };
  });
}

export type MyProfile = { fullName: string | null; memberNo: string };
export type DealerMembership = {
  dealerId: string;
  dealerName: string;
  dealerStatus: 'pending' | 'active' | 'suspended' | 'rejected';
  role: DealerRole;
  /** Bayinin ülkesi (ISO, iki harf). */
  country: string;
};

export async function getMyProfile(client: Client, userId: string): Promise<MyProfile | null> {
  const { data } = await client
    .from('profiles')
    .select('full_name, member_no')
    .eq('id', userId)
    .maybeSingle();
  return data ? { fullName: data.full_name, memberNo: data.member_no } : null;
}

/** Kullanıcının aktif bayi üyelikleri (RLS: yalnız kendi bayileri). */
export async function getMyDealerMemberships(client: Client, userId: string): Promise<DealerMembership[]> {
  const { data, error } = await client
    .from('dealer_members')
    .select('dealer_id, role, dealers(name, status, country)')
    .eq('user_id', userId)
    .eq('is_active', true);
  if (error) throw error;
  return (data ?? []).flatMap((m) =>
    m.dealers
      ? [
          {
            dealerId: m.dealer_id,
            dealerName: m.dealers.name,
            dealerStatus: m.dealers.status as DealerMembership['dealerStatus'],
            role: m.role as DealerMembership['role'],
            country: m.dealers.country,
          },
        ]
      : [],
  );
}
