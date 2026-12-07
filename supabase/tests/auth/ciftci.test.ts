/** Faz 4 — çiftçi kaydı: ekle, ara (ad/telefon), mükerrer telefon, düzenle, bayi izolasyonu. */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  createFarmer,
  createSupabase,
  findFarmersByPhone,
  getFarmer,
  listFarmers,
  updateFarmer,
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

async function dealerUser(dealerName: string) {
  const email = `${randomUUID().slice(0, 8)}-${run}@test.local`;
  const password = `Sifre-${run}!`;
  const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  const { data: d } = await admin
    .from('dealers')
    .insert({ name: dealerName, status: 'active' })
    .select('id')
    .single();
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

describe('Çiftçi kaydı', () => {
  let A: Awaited<ReturnType<typeof dealerUser>>;
  let B: Awaited<ReturnType<typeof dealerUser>>;
  let sukruId = '';

  beforeAll(async () => {
    [A, B] = await Promise.all([dealerUser(`A Tarım ${run}`), dealerUser(`B Tarım ${run}`)]);
  });

  it('çiftçi eklenir; boşluklar temizlenir', async () => {
    const r = await createFarmer(A.client, A.dealerId, {
      fullName: '  Şükrü   Çelik ',
      phone: '0532 000 11 22',
      village: 'Beykonak',
      district: ' Kumluca ',
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    sukruId = r.farmer.id;
    expect(r.farmer).toMatchObject({ fullName: 'Şükrü Çelik', village: 'Beykonak', district: 'Kumluca' });
    await createFarmer(A.client, A.dealerId, {
      fullName: 'Ahmet Yılmaz',
      phone: '05551112233',
      village: '',
      district: '',
    });
    await createFarmer(A.client, A.dealerId, {
      fullName: 'İsmail Işık',
      phone: '05554445566',
      village: '',
      district: '',
    });
  });

  it('liste ada göre sıralı', async () => {
    expect((await listFarmers(A.client, A.dealerId)).map((f) => f.fullName)).toEqual([
      'Ahmet Yılmaz',
      'İsmail Işık',
      'Şükrü Çelik',
    ]);
  });

  it.each([
    ['sukru', ['Şükrü Çelik']],
    ['ŞÜKRÜ', ['Şükrü Çelik']],
    ['ismail', ['İsmail Işık']],
    ['isik', ['İsmail Işık']],
    ['0532', ['Şükrü Çelik']],
    ['111 22', ['Ahmet Yılmaz']],
    ['zzz', []],
  ])('arama "%s"', async (q, names) => {
    expect((await listFarmers(A.client, A.dealerId, q)).map((f) => f.fullName)).toEqual(names);
  });

  it('aynı telefon bulunur (farklı yazılışla), düzenlenen kişi hariç tutulur', async () => {
    expect(
      (await findFarmersByPhone(A.client, A.dealerId, '+90 532 000 1122')).map((f) => f.fullName),
    ).toEqual(['Şükrü Çelik']);
    expect(await findFarmersByPhone(A.client, A.dealerId, '05320001122', sukruId)).toEqual([]);
  });

  it('başka bayi aynı telefonu ve çiftçiyi göremez', async () => {
    expect(await findFarmersByPhone(B.client, B.dealerId, '05320001122')).toEqual([]);
    expect(await listFarmers(B.client, A.dealerId, 'sukru')).toEqual([]);
    expect(await getFarmer(B.client, sukruId)).toBeNull();
  });

  it('başka bayinin çiftçisi düzenlenemez / eklenemez', async () => {
    expect(
      await updateFarmer(B.client, sukruId, {
        fullName: 'Değişti',
        phone: '05550000000',
        village: '',
        district: '',
      }),
    ).toEqual({ ok: false, error: 'not_allowed' });
    expect(
      await createFarmer(B.client, A.dealerId, {
        fullName: 'Sahte',
        phone: '05550000000',
        village: '',
        district: '',
      }),
    ).toEqual({ ok: false, error: 'not_allowed' });
  });

  it('kendi çiftçisini düzenler', async () => {
    expect(
      await updateFarmer(A.client, sukruId, {
        fullName: 'Şükrü Çelik',
        phone: '0533 999 88 77',
        village: 'Mavikent',
        district: 'Kumluca',
      }),
    ).toEqual({ ok: true });
    expect(await getFarmer(A.client, sukruId)).toMatchObject({
      phone: '0533 999 88 77',
      village: 'Mavikent',
    });
    expect((await listFarmers(A.client, A.dealerId, '0533')).map((f) => f.fullName)).toEqual(['Şükrü Çelik']);
  });
});
