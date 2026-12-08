/**
 * Faz 10 — çiftçi bağlantı kodu, gerçek Supabase (Auth + RLS + Realtime) üzerinde.
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  createFarmer,
  createLinkCode,
  createSupabase,
  getFarmerLink,
  listMyDealers,
  listPlans,
  redeemLinkCode,
  type Database,
} from '@savran/supabase-client';
import { describe, expect, it, beforeAll } from 'vitest';

const env = Object.fromEntries(
  execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf8' })
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')];
    }),
);
const admin = createClient<Database>(env.API_URL, env.SECRET_KEY, { auth: { persistSession: false } });
const run = randomUUID().slice(0, 8);

async function signedIn(fullName = 'Test Kişi') {
  const email = `${randomUUID().slice(0, 8)}-${run}@test.local`;
  const password = `Sifre-${run}!`;
  const { data } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  const store = new Map<string, string>();
  const client = createSupabase(
    { url: env.API_URL, publishableKey: env.PUBLISHABLE_KEY },
    {
      auth: {
        autoRefreshToken: false,
        storage: {
          getItem: (k) => store.get(k) ?? null,
          setItem: (k, v) => void store.set(k, v),
          removeItem: (k) => void store.delete(k),
        },
      },
    },
  );
  await client.auth.signInWithPassword({ email, password });
  return { client, userId: data.user!.id };
}

async function dealer(name: string) {
  const u = await signedIn(`${name} Sahibi`);
  const { data: d } = await admin.from('dealers').insert({ name, status: 'active' }).select('id').single();
  await admin.from('dealer_members').insert({ dealer_id: d!.id, user_id: u.userId, role: 'owner' });
  return { ...u, dealerId: d!.id };
}

describe('Çiftçi bağlantı kodu', () => {
  let A: Awaited<ReturnType<typeof dealer>>;
  let B: Awaited<ReturnType<typeof dealer>>;
  let farmerUser: Awaited<ReturnType<typeof signedIn>>;
  let other: Awaited<ReturnType<typeof signedIn>>;
  let farmerId = '';

  beforeAll(async () => {
    [A, B, farmerUser, other] = await Promise.all([
      dealer(`A ${run}`),
      dealer(`B ${run}`),
      signedIn('Hasan Çiftçi'),
      signedIn('Başka Kişi'),
    ]);
    const f = await createFarmer(A.client, A.dealerId, {
      fullName: `Hasan Yılmaz ${run}`,
      phone: '05551112244',
      village: '',
      district: '',
    });
    if (!f.ok) throw new Error('çiftçi eklenemedi');
    farmerId = f.farmer.id;
  });

  it('bayi 4 rakamlı kod üretir; başka bayi ve çiftçi üretemez', async () => {
    const r = await createLinkCode(A.client, farmerId);
    expect(r.ok && /^\d{4}$/.test(r.code)).toBe(true);
    const mins = r.ok ? (Date.parse(r.expiresAt) - Date.now()) / 60000 : 0;
    expect(mins).toBeGreaterThan(29);
    expect(mins).toBeLessThanOrEqual(30.5);
    expect(await createLinkCode(B.client, farmerId)).toEqual({ ok: false, error: 'not_allowed' });
    expect(await createLinkCode(farmerUser.client, farmerId)).toEqual({ ok: false, error: 'not_allowed' });
  });

  it('çiftçi kodla bağlanır; bayi ekranına anında "bağlı" gelir; kod tek kullanımlık', async () => {
    const r = await createLinkCode(A.client, farmerId);
    if (!r.ok) throw new Error('kod yok');
    expect(await getFarmerLink(A.client, farmerId)).toBeNull();

    // Bayinin ekranı farmer_links değişikliğini Realtime ile dinler.
    const events: string[] = [];
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('abonelik zaman aşımı')), 20000);
      A.client
        .channel(`baglanti-${run}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'farmer_links', filter: `farmer_id=eq.${farmerId}` },
          (p) => events.push(p.eventType),
        )
        .on('system', {}, (p: { extension?: string; status?: string }) => {
          if (p?.extension === 'postgres_changes' && p?.status === 'ok') {
            clearTimeout(t);
            resolve();
          }
        })
        .subscribe();
    });

    const ok = await redeemLinkCode(farmerUser.client, ` ${r.code.slice(0, 2)} ${r.code.slice(2)} `);
    expect(ok).toEqual({ ok: true, dealerName: `A ${run}`, already: false });
    for (let i = 0; i < 50 && events.length === 0; i++) await new Promise((res) => setTimeout(res, 200));
    expect(events).toContain('INSERT');
    expect(await getFarmerLink(A.client, farmerId)).not.toBeNull();
    expect((await listMyDealers(farmerUser.client)).map((d) => d.dealerName)).toEqual([`A ${run}`]);
    expect(await listPlans(farmerUser.client, { asFarmer: true })).toEqual([]);

    expect(await redeemLinkCode(other.client, r.code)).toEqual({ ok: false, error: 'invalid_code' });
  });

  it('dolu kayda başka hesap bağlanamaz; B bayisi bağlantıyı göremez', async () => {
    const r = await createLinkCode(A.client, farmerId);
    if (!r.ok) throw new Error('kod yok');
    expect(await redeemLinkCode(other.client, r.code)).toEqual({ ok: false, error: 'farmer_taken' });
    expect(await getFarmerLink(B.client, farmerId)).toBeNull();
  });

  it('5 yanlış denemeden sonra 15 dakika kilitlenir', async () => {
    const tries = [];
    for (const c of ['1', '12', '123', '12345', '9']) tries.push((await redeemLinkCode(other.client, c)).ok);
    expect(tries.every((x) => x === false)).toBe(true);
    expect(await redeemLinkCode(other.client, '0000')).toEqual({ ok: false, error: 'too_many_attempts' });
  });
});
