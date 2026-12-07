/** Faz 5 — arazi, konum, sezon; çiftçinin kendi arazilerini görmesi; bayi izolasyonu. */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  createField,
  createFarmer,
  createSeason,
  createSupabase,
  getField,
  listFieldsByFarmer,
  listMyFieldsAsFarmer,
  listSeasons,
  setFieldLocation,
  updateField,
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

async function signedIn() {
  const email = `${randomUUID().slice(0, 8)}-${run}@test.local`;
  const password = `Sifre-${run}!`;
  const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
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
  const u = await signedIn();
  const { data: d } = await admin.from('dealers').insert({ name, status: 'active' }).select('id').single();
  await admin.from('dealer_members').insert({ dealer_id: d!.id, user_id: u.userId, role: 'owner' });
  return { ...u, dealerId: d!.id };
}

describe('Arazi, konum ve sezon', () => {
  let A: Awaited<ReturnType<typeof dealer>>;
  let B: Awaited<ReturnType<typeof dealer>>;
  let farmerUser: Awaited<ReturnType<typeof signedIn>>;
  let farmerId = '';
  let fieldId = '';

  beforeAll(async () => {
    [A, B, farmerUser] = await Promise.all([dealer(`A ${run}`), dealer(`B ${run}`), signedIn()]);
    const f = await createFarmer(A.client, A.dealerId, {
      fullName: 'Ahmet Yılmaz',
      phone: '05551112233',
      village: '',
      district: '',
    });
    if (!f.ok) throw new Error('çiftçi eklenemedi');
    farmerId = f.farmer.id;
    await admin
      .from('farmer_links')
      .insert({ farmer_id: farmerId, dealer_id: A.dealerId, user_id: farmerUser.userId });
  });

  it('arazi eklenir (dekar, ürün, ekim tarihi)', async () => {
    const r = await createField(A.client, A.dealerId, farmerId, {
      name: ' Domates  Serası ',
      areaDecare: 5.5,
      crop: 'Domates',
      variety: 'Rio Grande',
      plantedOn: '2026-09-15',
      notes: '',
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    fieldId = r.field.id;
    expect(r.field).toMatchObject({
      name: 'Domates Serası',
      areaDecare: 5.5,
      crop: 'Domates',
      plantedOn: '2026-09-15',
      latitude: null,
      notes: null,
    });
    expect((await listFieldsByFarmer(A.client, farmerId)).map((f) => f.name)).toEqual(['Domates Serası']);
  });

  it('konum işaretlenir; doğruluk ve tarih sunucuda yazılır', async () => {
    const r = await setFieldLocation(A.client, fieldId, 36.367891, 30.293456, 7.64);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.field).toMatchObject({ latitude: 36.367891, longitude: 30.293456, accuracyM: 7.6 });
    expect(r.field.locationSetAt).not.toBeNull();
    const { data } = await admin.from('fields').select('location_set_by').eq('id', fieldId).single();
    expect(data?.location_set_by).toBe(A.userId);
  });

  it('düzenlemede konum korunur', async () => {
    expect(
      await updateField(A.client, fieldId, {
        name: 'Domates Serası',
        areaDecare: 6,
        crop: 'Domates',
        variety: '',
        plantedOn: null,
        notes: 'Damla sulama',
      }),
    ).toEqual({ ok: true });
    expect(await getField(A.client, fieldId)).toMatchObject({
      areaDecare: 6,
      variety: null,
      latitude: 36.367891,
    });
  });

  it('sezon eklenir ve listelenir (yeni üstte)', async () => {
    await createSeason(A.client, A.dealerId, fieldId, {
      name: '2026 İlkbahar',
      crop: 'Domates',
      variety: '',
      startedOn: null,
    });
    expect(
      await createSeason(A.client, A.dealerId, fieldId, {
        name: '2026 Güz',
        crop: 'Domates',
        variety: '',
        startedOn: '2026-09-15',
      }),
    ).toEqual({ ok: true });
    expect((await listSeasons(A.client, fieldId)).map((s) => s.name)).toEqual(['2026 Güz', '2026 İlkbahar']);
  });

  it('bağlı çiftçi kendi arazisini bayi adıyla görür, değiştiremez', async () => {
    const mine = await listMyFieldsAsFarmer(farmerUser.client);
    expect(mine.map((f) => [f.name, f.dealerName])).toEqual([['Domates Serası', `A ${run}`]]);
    expect(await setFieldLocation(farmerUser.client, fieldId, 1, 1, 5)).toEqual({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('başka bayi araziyi göremez, konumunu değiştiremez, çiftçiye arazi ekleyemez', async () => {
    expect(await getField(B.client, fieldId)).toBeNull();
    expect(await setFieldLocation(B.client, fieldId, 1, 1, 5)).toEqual({ ok: false, error: 'not_allowed' });
    const r = await createField(B.client, A.dealerId, farmerId, {
      name: 'Sahte',
      areaDecare: null,
      crop: '',
      variety: '',
      plantedOn: null,
      notes: '',
    });
    expect(r.ok).toBe(false);
    expect(await listSeasons(B.client, fieldId)).toEqual([]);
  });
});
