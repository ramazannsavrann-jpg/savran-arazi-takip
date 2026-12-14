/** Faz 6 — gübre kataloğu: merkezi ürünler, arama, bayi ürünü ekle/düzenle/kaldır, izolasyon. */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  createDealerProduct,
  createSupabase,
  listProducts,
  updateDealerProduct,
  type Database,
} from '@savran/supabase-client';
import { beforeAll, describe, expect, it } from 'vitest';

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

async function dealer(name: string) {
  const email = `${randomUUID().slice(0, 8)}-${run}@test.local`;
  const password = `Sifre-${run}!`;
  const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  const { data: d } = await admin.from('dealers').insert({ name, status: 'active' }).select('id').single();
  await admin.from('dealer_members').insert({ dealer_id: d!.id, user_id: data.user!.id, role: 'owner' });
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
  return { client, dealerId: d!.id };
}

describe('Gübre kataloğu', () => {
  let A: Awaited<ReturnType<typeof dealer>>;
  let B: Awaited<ReturnType<typeof dealer>>;
  let ownId = '';
  const ownName = `Sıvı Kalsiyum Plus ${run}`;

  beforeAll(async () => {
    [A, B] = await Promise.all([dealer(`A ${run}`), dealer(`B ${run}`)]);
  });

  it('merkezi katalog: 63 ürün, kategori sırasıyla', async () => {
    const all = await listProducts(A.client);
    const central = all.filter((p) => !p.own);
    expect(central.length).toBe(63);
    expect(central[0]?.displayName).toBe('18-18-18');
  });

  it.each([
    ['amonyum sülfat', 'Şeker gübre (Amonyum sülfat)'],
    ['seker', 'Şeker gübre (Amonyum sülfat)'],
    ['12-61-0', 'MAP (Monoamonyum fosfat)'],
    ['humik', 'Humik asit'],
    ['yogurt', 'Yoğurt kalsiyum'],
    ['durdurucu', 'Durdurucu'],
  ])('arama "%s" → %s', async (q, name) => {
    expect((await listProducts(A.client, { query: q })).map((p) => p.displayName)).toContain(name);
  });

  it('kategori filtresi', async () => {
    const micro = await listProducts(A.client, { category: 'micro' });
    expect(micro.map((p) => p.displayName)).toEqual([
      'İz element',
      'Şelatlı demir',
      'Çinko',
      'Çinko-Bor',
      'Bor',
      'Mangan',
      'Bakır',
      'Demir-Mangan-Çinko',
      'Çinko-Mangan',
      'Bakır-Mangan-Çinko',
      'Çinko-Bor-Molibden',
      'Bor-Demir-Çinko',
      'Humatlı demir',
    ]);
  });

  it('bayi kendi ürününü ekler; aynı adla ikincisi engellenir', async () => {
    const r = await createDealerProduct(A.client, A.dealerId, {
      category: 'other',
      displayName: ownName,
      formula: '',
      defaultUnit: 'L',
    });
    expect(r.ok).toBe(true);
    if (r.ok) ownId = r.product.id;
    expect(
      await createDealerProduct(A.client, A.dealerId, {
        category: 'other',
        displayName: ownName.toUpperCase(),
        formula: '',
        defaultUnit: 'L',
      }),
    ).toEqual({ ok: false, error: 'duplicate' });
    expect(
      (await listProducts(A.client, { query: 'kalsiyum plus' })).map((p) => [p.displayName, p.own]),
    ).toEqual([[ownName, true]]);
  });

  it('başka bayi bu ürünü göremez/değiştiremez', async () => {
    expect(await listProducts(B.client, { query: 'kalsiyum plus' })).toEqual([]);
    expect(await updateDealerProduct(B.client, ownId, { displayName: 'Ele geçirildi' })).toEqual({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('bayi merkezi ürünü değiştiremez', async () => {
    const central = (await listProducts(A.client, { query: '20-20-20' }))[0]!;
    expect(await updateDealerProduct(A.client, central.id, { displayName: 'Değişti' })).toEqual({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('listeden kaldırılan ürün seçimde görünmez, "Ürünlerim"de kaldırıldı olarak görünür', async () => {
    expect(await updateDealerProduct(A.client, ownId, { isActive: false })).toEqual({ ok: true });
    expect(await listProducts(A.client, { query: 'kalsiyum plus' })).toEqual([]);
    const withInactive = await listProducts(A.client, { query: 'kalsiyum plus', includeInactive: true });
    expect(withInactive.map((p) => p.isActive)).toEqual([false]);
    expect(await updateDealerProduct(A.client, ownId, { isActive: true })).toEqual({ ok: true });
  });
});
