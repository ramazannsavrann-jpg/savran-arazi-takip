/** Faz 14 — yönetici paneli: bayiler, askıya alma, üye no arama, merkezi katalog, erişim kayıtları + izolasyon. */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { classifyAudit } from '@savran/shared';
import {
  createCentralProduct,
  createFarmer,
  createSupabase,
  findMemberByNo,
  listAllDealers,
  listAllFarmers,
  listAllUsers,
  listAuditLog,
  listProducts,
  setDealerSuspended,
  updateCentralProduct,
  type Database,
} from '@savran/supabase-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const env = Object.fromEntries(
  execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf8' })
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')];
    }),
);
const service = createClient<Database>(env.API_URL, env.SECRET_KEY, { auth: { persistSession: false } });
const run = randomUUID().slice(0, 8);

async function user(fullName: string) {
  const email = `${randomUUID().slice(0, 8)}-${run}@test.local`;
  const password = `Sifre-${run}!`;
  const { data } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  const id = data.user!.id;
  await service.from('profiles').update({ full_name: fullName }).eq('id', id);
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
  const { data: p } = await service.from('profiles').select('member_no').eq('id', id).single();
  return { client, id, memberNo: p!.member_no };
}

async function dealer(name: string) {
  const u = await user(`Sahip ${name}`);
  const { data: d } = await service.from('dealers').insert({ name, status: 'active' }).select('id').single();
  await service.from('dealer_members').insert({ dealer_id: d!.id, user_id: u.id, role: 'owner' });
  return { ...u, dealerId: d!.id, name };
}

describe('Yönetici paneli', () => {
  let admin: Awaited<ReturnType<typeof user>>;
  let A: Awaited<ReturnType<typeof dealer>>;
  let B: Awaited<ReturnType<typeof dealer>>;
  const productName = `Yeni Sıvı Bor ${run}`;
  let productId = '';

  beforeAll(async () => {
    [admin, A, B] = await Promise.all([
      user(`Yönetici ${run}`),
      dealer(`A Tarım ${run}`),
      dealer(`B Tarım ${run}`),
    ]);
    await service.from('platform_admins').insert({ user_id: admin.id });
  });

  // Merkezi katalog sayısını değiştirmemek için (katalog.test.ts 32 ürün bekler) eklenen ürün silinir.
  afterAll(async () => {
    await service.from('products').delete().like('display_name', `%${run}%`).is('dealer_id', null);
  });

  it('yönetici tüm bayileri sahibiyle görür; bayi yalnız kendini', async () => {
    const all = await listAllDealers(admin.client);
    const b = all.find((d) => d.dealerId === B.dealerId);
    expect(b).toMatchObject({ name: B.name, status: 'active', ownerMemberNo: B.memberNo, memberCount: 1 });
    expect(all.some((d) => d.dealerId === A.dealerId)).toBe(true);

    const mine = await listAllDealers(A.client);
    expect(mine.map((d) => d.dealerId)).toEqual([A.dealerId]);
  });

  it('bayi kendi bayisini askıya alamaz / başka bayiyi hiç göremez', async () => {
    expect(await setDealerSuspended(A.client, A.dealerId, true)).toEqual({ ok: false, error: 'not_allowed' });
    expect(await setDealerSuspended(A.client, B.dealerId, true)).toEqual({ ok: false, error: 'not_allowed' });
    const { data } = await service.from('dealers').select('status').in('id', [A.dealerId, B.dealerId]);
    expect(data!.map((r) => r.status)).toEqual(['active', 'active']);
  });

  it('yönetici askıya alır: bayi okur ama yazamaz; yeniden etkinleştirir; kayda geçer', async () => {
    expect(await setDealerSuspended(admin.client, B.dealerId, true)).toEqual({ ok: true });
    // Zaten askıdaki bayiyi tekrar askıya alma: değişiklik yok.
    expect(await setDealerSuspended(admin.client, B.dealerId, true)).toEqual({
      ok: false,
      error: 'not_allowed',
    });
    const blocked = await createFarmer(B.client, B.dealerId, {
      fullName: 'Ali Veli',
      phone: '05321234567',
      village: '',
      district: '',
    });
    expect(blocked.ok).toBe(false);

    expect(await setDealerSuspended(admin.client, B.dealerId, false)).toEqual({ ok: true });
    const okNow = await createFarmer(B.client, B.dealerId, {
      fullName: 'Ali Veli',
      phone: '05321234567',
      village: '',
      district: '',
    });
    expect(okNow.ok).toBe(true);

    const log = await listAuditLog(admin.client);
    const kinds = log.filter((e) => e.targetId === B.dealerId).map((e) => classifyAudit(e).kind);
    expect(kinds.slice(0, 2)).toEqual(['dealer_reactivated', 'dealer_suspended']);
    expect(log[0]!.adminMemberNo).toBe(admin.memberNo);
  });

  it('üye no arama: yönetici herkesi bulur; bayi başkasının sahibini bulamaz', async () => {
    const found = await findMemberByNo(admin.client, B.memberNo.replace(/^ST0*/, 'st'));
    expect(found).toMatchObject({
      userId: B.id,
      memberNo: B.memberNo,
      fullName: `Sahip ${B.name}`,
      isAdmin: false,
      memberships: [{ dealerName: B.name, role: 'owner', isActive: true }],
    });
    expect((await findMemberByNo(admin.client, admin.memberNo))?.isAdmin).toBe(true);
    expect(await findMemberByNo(A.client, B.memberNo)).toBeNull();
    expect(await findMemberByNo(admin.client, 'ST999999999')).toBeNull();
    expect(await findMemberByNo(admin.client, 'abc')).toBeNull();
  });

  it('merkezi katalog: yönetici ekler/düzenler/kaldırır; bayi yapamaz', async () => {
    const input = {
      category: 'micro' as const,
      displayName: productName,
      formula: '',
      defaultUnit: 'kg' as const,
    };
    const r = await createCentralProduct(admin.client, input);
    expect(r.ok).toBe(true);
    if (r.ok) productId = r.product.id;
    expect(
      await createCentralProduct(admin.client, { ...input, displayName: productName.toUpperCase() }),
    ).toEqual({
      ok: false,
      error: 'duplicate',
    });
    expect((await createCentralProduct(A.client, { ...input, displayName: `X ${run}` })).ok).toBe(false);

    // Bayi merkezi ürünü göremez değil — görür ama değiştiremez.
    const seen = await listProducts(A.client, { query: productName });
    expect(seen.map((p) => p.id)).toEqual([productId]);
    expect(await updateCentralProduct(A.client, productId, { isActive: false })).toEqual({
      ok: false,
      error: 'not_allowed',
    });

    expect(await updateCentralProduct(admin.client, productId, { formula: 'B %11' })).toEqual({ ok: true });
    expect(await updateCentralProduct(admin.client, productId, { isActive: false })).toEqual({ ok: true });
    expect(await listProducts(A.client, { query: productName })).toEqual([]);
    expect(await updateCentralProduct(admin.client, productId, { isActive: true })).toEqual({ ok: true });

    const log = await listAuditLog(admin.client);
    const kinds = log.filter((e) => e.targetId === productId).map((e) => classifyAudit(e).kind);
    expect(kinds).toEqual(['product_restored', 'product_removed', 'product_updated', 'product_added']);
  });

  it('yönetici bütün çiftçileri yalnız okur (KARARLAR 43); planları göremez; bayi başkasınınkini göremez', async () => {
    // B bayisinde önceki testte "Ali Veli" kaydedildi; A'ya bir çiftçi + arazi ekle.
    const f = await createFarmer(A.client, A.dealerId, {
      fullName: `Şükrü Kaya ${run}`,
      phone: '05329998877',
      village: 'Beykonak',
      district: 'Kumluca',
    });
    expect(f.ok).toBe(true);
    if (!f.ok) return;
    await service.from('fields').insert({ dealer_id: A.dealerId, farmer_id: f.farmer.id, name: 'Sera 1' });

    const all = await listAllFarmers(admin.client, { query: `sukru kaya ${run}` });
    expect(all).toEqual([
      expect.objectContaining({
        farmerId: f.farmer.id,
        dealerId: A.dealerId,
        dealerName: A.name,
        fieldCount: 1,
        linked: false,
      }),
    ]);
    // Kullanıcılar (KARARLAR 81): yönetici giriş e-postasını görür, bayi listeyi alamaz.
    const users = await listAllUsers(admin.client);
    expect(users.find((u) => u.userId === A.id)).toMatchObject({
      email: expect.stringContaining('@test.local'),
      ownerOf: [A.name],
      farmerOf: [],
      pushEnabled: false,
    });
    expect(users.find((u) => u.userId === A.id)?.lastUsedAt).toBeTruthy();
    await expect(listAllUsers(A.client)).rejects.toMatchObject({ message: 'not_allowed' });
    const ofB = await listAllFarmers(admin.client, { dealerId: B.dealerId });
    expect(ofB.map((x) => x.fullName)).toEqual(['Ali Veli']);
    expect((await listAllFarmers(admin.client, { query: '0532 999 88' })).map((x) => x.farmerId)).toContain(
      f.farmer.id,
    );
    const dealers = await listAllDealers(admin.client);
    expect(dealers.find((d) => d.dealerId === A.dealerId)?.farmerCount).toBe(1);

    // Bayi listAllFarmers ile yalnız kendi çiftçilerini görür.
    const mine = await listAllFarmers(A.client);
    expect(mine.every((x) => x.dealerId === A.dealerId)).toBe(true);
    expect(await listAllFarmers(A.client, { dealerId: B.dealerId })).toEqual([]);

    // Yönetici çiftçiyi değiştiremez; planlar ve ziyaretler yöneticiye kapalı.
    const { data: upd } = await admin.client
      .from('farmers')
      .update({ full_name: 'Değişti' })
      .eq('id', f.farmer.id)
      .select('id');
    expect(upd ?? []).toEqual([]);
    const { data: plans } = await admin.client.from('fertilization_plans').select('id');
    expect(plans).toEqual([]);
    const { data: visits } = await admin.client.from('visits').select('id');
    expect(visits).toEqual([]);
    expect(await listAuditLog(A.client)).toEqual([]);
  });
});
