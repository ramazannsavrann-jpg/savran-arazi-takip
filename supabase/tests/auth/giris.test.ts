/**
 * Faz 2 — Giriş: yerel Supabase Auth + Mailpit (yerel posta kutusu) ile uçtan uca.
 * Mobil ve web'in kullandığı @savran/supabase-client fonksiyonları gerçek sunucuya karşı denenir.
 * E-postadaki 6 haneli kod, Mailpit API'sinden okunur (kullanıcının e-postasını açması gibi).
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createSupabase } from '@savran/supabase-client';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  completeOAuthRedirect,
  getMyDealerMemberships,
  getMyProfile,
  resendSignUpCode,
  resetPasswordWithCode,
  sendPasswordResetCode,
  signInWithPassword,
  signOut,
  signUpWithPassword,
  startGoogleSignIn,
  verifySignUpCode,
  type Database,
} from '@savran/supabase-client';

const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8' }).replace(/^[^{]*/, ''),
);
const URL_ = status.API_URL as string;
const PUBLIC_KEY = (status.PUBLISHABLE_KEY ?? status.ANON_KEY) as string;
const ADMIN_KEY = (status.SECRET_KEY ?? status.SERVICE_ROLE_KEY) as string;
const MAILPIT = 'http://127.0.0.1:54324';

const admin = createClient<Database>(URL_, ADMIN_KEY, { auth: { persistSession: false } });

/** Uygulamalarla aynı yoldan (createSupabase) oluşturulan istemci; oturum bellekte. */
function newClient() {
  const store = new Map<string, string>();
  return createSupabase(
    { url: URL_, publishableKey: PUBLIC_KEY },
    {
      auth: {
        autoRefreshToken: false,
        flowType: 'pkce',
        storage: {
          getItem: (k) => store.get(k) ?? null,
          setItem: (k, v) => void store.set(k, v),
          removeItem: (k) => void store.delete(k),
        },
      },
    },
  );
}

/** Mailpit'te bu adrese gelen ve konusu `subject` içeren son e-postadaki 6 haneli kod. */
async function latestCode(email: string, subject: string, after: number): Promise<string> {
  for (let i = 0; i < 50; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const list = (await res.json()) as { messages: { ID: string; Subject: string; Created: string }[] };
    const msg = list.messages.find((m) => m.Subject.includes(subject) && Date.parse(m.Created) >= after);
    if (msg) {
      const body = (await (await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`)).json()) as { HTML: string };
      const code = body.HTML.match(/>\s*(\d{6})\s*</)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`${email} için "${subject}" e-postası gelmedi`);
}

const run = randomUUID().slice(0, 8);
const email = `ciftci-${run}@test.local`;
const password = 'Domates-2026';

describe('Kayıt → e-posta kodu → giriş', () => {
  const client = newClient();
  let userId = '';

  it('kayıt olunca oturum açılmaz, kod istenir', async () => {
    const r = await signUpWithPassword(client, {
      fullName: 'İsmail Çiftçi',
      email: `  ${email.toUpperCase()} `,
      password,
    });
    expect(r).toEqual({ ok: true, needsCode: true });
  });

  it('doğrulanmamış hesapla giriş: "e-posta doğrulanmadı"', async () => {
    const r = await signInWithPassword(newClient(), email, password);
    expect(r).toEqual({ ok: false, error: 'email_not_confirmed' });
  });

  it('yanlış kod reddedilir', async () => {
    const r = await verifySignUpCode(client, email, '000000');
    expect(r).toEqual({ ok: false, error: 'code_invalid' });
  });

  it('e-postadaki Türkçe şablonlu kod ile hesap doğrulanır ve oturum açılır', async () => {
    const t0 = Date.now() - 60_000;
    const code = await latestCode(email, 'doğrulama kodunuz', t0);
    const r = await verifySignUpCode(client, email, code);
    expect(r.ok).toBe(true);
    if (r.ok) userId = r.session.user.id;
  });

  it('profil oluştu: ad + ST üye numarası', async () => {
    const p = await getMyProfile(client, userId);
    expect(p?.fullName).toBe('İsmail Çiftçi');
    expect(p?.memberNo).toMatch(/^ST\d{6,}$/);
  });

  it('bayiye bağlı değilse bayi üyeliği boş döner', async () => {
    expect(await getMyDealerMemberships(client, userId)).toEqual([]);
  });

  it('bayiye eklenince üyelik ve bayi adı görünür', async () => {
    const { data: dealer } = await admin
      .from('dealers')
      .insert({ name: `A Tarım ${run}`, status: 'active' })
      .select('id')
      .single();
    await admin.from('dealer_members').insert({ dealer_id: dealer!.id, user_id: userId, role: 'employee' });
    expect(await getMyDealerMemberships(client, userId)).toEqual([
      {
        dealerId: dealer!.id,
        dealerName: `A Tarım ${run}`,
        dealerStatus: 'active',
        role: 'employee',
        country: 'TR',
      },
    ]);
  });

  it('çıkış yapınca oturum kapanır', async () => {
    expect(await signOut(client)).toEqual({ ok: true });
    expect((await client.auth.getSession()).data.session).toBeNull();
  });

  it('doğru şifre ile giriş (büyük harfli/boşluklu e-posta da olur)', async () => {
    const r = await signInWithPassword(newClient(), ` ${email.toUpperCase()}`, password);
    expect(r.ok).toBe(true);
  });

  it('yanlış şifre: "e-posta veya şifre yanlış"', async () => {
    expect(await signInWithPassword(newClient(), email, 'yanlis-sifre')).toEqual({
      ok: false,
      error: 'invalid_credentials',
    });
  });

  it('aynı e-posta ile ikinci kayıt: "zaten hesap var"', async () => {
    expect(await signUpWithPassword(newClient(), { fullName: 'Başka', email, password })).toEqual({
      ok: false,
      error: 'user_already_exists',
    });
  });

  it('kısa şifre sunucuda da reddedilir', async () => {
    const r = await signUpWithPassword(newClient(), {
      fullName: 'Kısa',
      email: `kisa-${run}@test.local`,
      password: '1234',
    });
    expect(r).toEqual({ ok: false, error: 'weak_password' });
  });
});

describe('Kod e-postası uygulamanın dilinde (KARARLAR 105)', () => {
  it('Almanca kayıt: Almanca kod e-postası', async () => {
    const e = `landwirt-${run}@test.local`;
    const t0 = Date.now() - 1000;
    await signUpWithPassword(newClient(), { fullName: 'Hans', email: e, password, lang: 'de' });
    expect(await latestCode(e, 'Ihr Bestätigungscode für Savran Field', t0)).toMatch(/^\d{6}$/);
  });
});

describe('Şifremi unuttum → kod → yeni şifre', () => {
  const resetEmail = `bayi-${run}@test.local`;
  const oldPassword = 'Biber-2026!';
  const newPassword = 'Hiyar-2027!';

  beforeAll(async () => {
    await admin.auth.admin.createUser({ email: resetEmail, password: oldPassword, email_confirm: true });
  });

  it('kod gönderilir; yanlış kodla şifre değişmez', async () => {
    const t0 = Date.now() - 1000;
    expect(await sendPasswordResetCode(newClient(), resetEmail)).toEqual({ ok: true });
    await latestCode(resetEmail, 'şifre yenileme kodunuz', t0);
    expect(await resetPasswordWithCode(newClient(), resetEmail, '111111', newPassword)).toEqual({
      ok: false,
      error: 'code_invalid',
    });
  });

  it('doğru kodla yeni şifre kaydedilir; eski şifre artık çalışmaz', async () => {
    const t0 = Date.now() - 1000;
    await new Promise((r) => setTimeout(r, 1100)); // max_frequency 1 sn
    expect(await sendPasswordResetCode(newClient(), resetEmail)).toEqual({ ok: true });
    const code = await latestCode(resetEmail, 'şifre yenileme kodunuz', t0);
    expect(await resetPasswordWithCode(newClient(), resetEmail, code, newPassword)).toEqual({ ok: true });
    expect((await signInWithPassword(newClient(), resetEmail, newPassword)).ok).toBe(true);
    expect(await signInWithPassword(newClient(), resetEmail, oldPassword)).toEqual({
      ok: false,
      error: 'invalid_credentials',
    });
  });

  it('şifre kaydedilemezse oturum AÇILMAZ (ör. yeni şifre eskisiyle aynı)', async () => {
    const t0 = Date.now() - 1000;
    await new Promise((r) => setTimeout(r, 1100));
    const client = newClient();
    const sessionEvents: string[] = [];
    client.auth.onAuthStateChange((e, session) => {
      if (session) sessionEvents.push(e);
    });
    expect(await sendPasswordResetCode(client, resetEmail)).toEqual({ ok: true });
    const code = await latestCode(resetEmail, 'şifre yenileme kodunuz', t0);
    expect(await resetPasswordWithCode(client, resetEmail, code, newPassword)).toEqual({
      ok: false,
      error: 'same_password',
    });
    expect((await client.auth.getSession()).data.session).toBeNull();
    expect(sessionEvents).toEqual([]);
  });

  it('oturum, yeni şifre kaydedildikten SONRA açılır (çıkışla yarışmaz)', async () => {
    const t0 = Date.now() - 1000;
    await new Promise((r) => setTimeout(r, 1100));
    const client = newClient();
    expect(await sendPasswordResetCode(client, resetEmail)).toEqual({ ok: true });
    const code = await latestCode(resetEmail, 'şifre yenileme kodunuz', t0);
    const finalPassword = 'Sogan-2028!';
    let passwordWorkedAtSignIn: boolean | null = null;
    client.auth.onAuthStateChange((_e, session) => {
      if (session && passwordWorkedAtSignIn === null) {
        // Oturum açıldığı anda yeni şifre sunucuda kayıtlı olmalı.
        void signInWithPassword(newClient(), resetEmail, finalPassword).then(
          (r) => (passwordWorkedAtSignIn = r.ok),
        );
      }
    });
    expect(await resetPasswordWithCode(client, resetEmail, code, finalPassword)).toEqual({ ok: true });
    expect((await client.auth.getSession()).data.session?.user.email).toBe(resetEmail);
    await new Promise((r) => setTimeout(r, 500));
    expect(passwordWorkedAtSignIn).toBe(true);
  });

  it('kayıtlı olmayan e-posta için de "gönderildi" der (hesap varlığı sızdırılmaz)', async () => {
    expect(await sendPasswordResetCode(newClient(), `yok-${run}@test.local`)).toEqual({ ok: true });
  });
});

describe('Kodu tekrar gönder', () => {
  it('doğrulanmamış hesaba yeni kod gider ve yeni kod çalışır', async () => {
    const e = `tekrar-${run}@test.local`;
    await signUpWithPassword(newClient(), { fullName: 'Tekrar', email: e, password });
    await new Promise((r) => setTimeout(r, 1100));
    const t0 = Date.now() - 500;
    expect(await resendSignUpCode(newClient(), e)).toEqual({ ok: true });
    const code = await latestCode(e, 'doğrulama kodunuz', t0);
    expect((await verifySignUpCode(newClient(), e, code)).ok).toBe(true);
  });
});

describe('Google girişi', () => {
  it('PKCE ile Google yetkilendirme adresi üretilir ve geri dönüş adresi korunur', async () => {
    const r = await startGoogleSignIn(newClient(), 'savranarazi://auth/callback', {
      skipBrowserRedirect: true,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const u = new URL(r.url);
    expect(u.pathname).toBe('/auth/v1/authorize');
    expect(u.searchParams.get('provider')).toBe('google');
    expect(u.searchParams.get('redirect_to')).toBe('savranarazi://auth/callback');
    expect(u.searchParams.get('code_challenge_method')).toBe('s256');
  });

  it('geri dönüşte kod yoksa / iptal edildiyse hata verir', async () => {
    expect(await completeOAuthRedirect(newClient(), 'savranarazi://auth/callback')).toEqual({
      ok: false,
      error: 'code_invalid',
    });
    expect(
      await completeOAuthRedirect(newClient(), 'savranarazi://auth/callback?error=access_denied'),
    ).toEqual({ ok: false, error: 'unknown' });
  });
});
