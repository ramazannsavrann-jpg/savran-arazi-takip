/**
 * Faz 3 — Bayi başvurusu → yönetici onayı → çalışan ekle/çıkar; @savran/supabase-client
 * fonksiyonları gerçek yerel Supabase'e karşı (mobil ve web bu fonksiyonları kullanır).
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  addDealerEmployee,
  cancelInvitation,
  leaveDealer,
  listMyInvitations,
  listPendingInvitations,
  respondInvitation,
  applyForDealer,
  createSupabase,
  getDealerInfo,
  getMyDealerMemberships,
  getMyProfile,
  isPlatformAdmin,
  listDealerMembers,
  listPendingApplications,
  removeDealerEmployee,
  reviewDealerApplication,
  updateDealerInfo,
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

async function user(label: string) {
  const email = `${randomUUID().slice(0, 8)}-${run}@test.local`;
  const password = `Sifre-${run}!`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: label },
  });
  if (error) throw error;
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
  const profile = await getMyProfile(client, data.user.id);
  return { id: data.user.id, client, memberNo: profile!.memberNo };
}

describe('Bayi başvurusu → onay → çalışan', () => {
  let owner: Awaited<ReturnType<typeof user>>;
  let worker: Awaited<ReturnType<typeof user>>;
  let boss: Awaited<ReturnType<typeof user>>;
  let dealerId = '';

  beforeAll(async () => {
    [owner, worker, boss] = await Promise.all([user('Sahip Kişi'), user('Çalışan Kişi'), user('Yönetici')]);
    await admin.from('platform_admins').insert({ user_id: boss.id });
  });

  it('başvuru: eksik telefon reddedilir, doğru başvuru "inceleniyor" açılır', async () => {
    expect(
      await applyForDealer(owner.client, {
        name: 'Öz Tarım',
        phone: '12',
        city: '',
        district: '',
        country: 'TR',
      }),
    ).toEqual({
      ok: false,
      error: 'phone_required',
    });
    const r = await applyForDealer(owner.client, {
      name: `Öz Tarım ${run}`,
      phone: '0555 111 22 33',
      city: 'Antalya',
      district: 'Kumluca',
      country: 'TR',
    });
    expect(r.ok).toBe(true);
    if (r.ok) dealerId = r.dealerId;
    expect(await getMyDealerMemberships(owner.client, owner.id)).toEqual([
      { dealerId, dealerName: `Öz Tarım ${run}`, dealerStatus: 'pending', role: 'owner', country: 'TR' },
    ]);
  });

  it('onaylanmadan çalışan eklenemez', async () => {
    expect(await addDealerEmployee(owner.client, dealerId, worker.memberNo)).toEqual({
      ok: false,
      error: 'dealer_not_active',
    });
  });

  it('yönetici olmayan başvuruları göremez/onaylayamaz', async () => {
    expect(await isPlatformAdmin(owner.client, owner.id)).toBe(false);
    // RLS: yönetici olmayan yalnız kendi başvurusunu görür, başkalarınınkini asla.
    expect((await listPendingApplications(owner.client)).map((a) => a.dealerId)).toEqual([dealerId]);
    expect(await reviewDealerApplication(owner.client, dealerId, true)).toEqual({
      ok: false,
      error: 'not_admin',
    });
  });

  it('yönetici bekleyen başvuruyu başvuran bilgisiyle görür ve onaylar', async () => {
    expect(await isPlatformAdmin(boss.client, boss.id)).toBe(true);
    const list = await listPendingApplications(boss.client);
    const app = list.find((a) => a.dealerId === dealerId);
    expect(app).toMatchObject({
      name: `Öz Tarım ${run}`,
      city: 'Antalya',
      district: 'Kumluca',
      applicantName: 'Sahip Kişi',
      applicantMemberNo: owner.memberNo,
    });
    expect(await reviewDealerApplication(boss.client, dealerId, true)).toEqual({ ok: true });
    expect((await getMyDealerMemberships(owner.client, owner.id))[0]?.dealerStatus).toBe('active');
  });

  it('sahip üye numarasıyla davet eder; ad onaydan önce görünmez; çalışan "Onayla" deyince eklenir', async () => {
    expect(await addDealerEmployee(owner.client, dealerId, 'ST999999')).toEqual({
      ok: false,
      error: 'member_not_found',
    });
    const r = await addDealerEmployee(owner.client, dealerId, ` ${worker.memberNo.toLowerCase()} `);
    expect(r).toEqual({ ok: true, memberNo: worker.memberNo });
    expect((await listDealerMembers(owner.client, dealerId)).map((m) => m.role)).toEqual(['owner']);
    expect((await listPendingInvitations(owner.client, dealerId)).map((p) => p.memberNo)).toEqual([
      worker.memberNo,
    ]);
    expect(await getMyDealerMemberships(worker.client, worker.id)).toEqual([]);
    const mine = await listMyInvitations(worker.client);
    expect(mine.map((m) => m.dealerName)).toEqual([`Öz Tarım ${run}`]);
    expect(await respondInvitation(worker.client, mine[0]!.id, true)).toEqual({ ok: true, accepted: true });
    expect(await listPendingInvitations(owner.client, dealerId)).toEqual([]);
    expect((await listDealerMembers(owner.client, dealerId)).map((m) => [m.fullName, m.role])).toEqual([
      ['Sahip Kişi', 'owner'],
      ['Çalışan Kişi', 'employee'],
    ]);
    expect((await getMyDealerMemberships(worker.client, worker.id))[0]).toMatchObject({
      dealerId,
      role: 'employee',
    });
  });

  it('çalışan bayi bilgisini değiştiremez; sahip değiştirir', async () => {
    const info = (await getDealerInfo(worker.client, dealerId))!;
    expect(await updateDealerInfo(worker.client, dealerId, { ...info, name: 'Değişti' })).toEqual({
      ok: false,
      error: 'not_owner',
    });
    expect(await updateDealerInfo(owner.client, dealerId, { ...info, phone: '0555 999 88 77' })).toEqual({
      ok: true,
    });
    expect((await getDealerInfo(owner.client, dealerId))?.phone).toBe('0555 999 88 77');
  });

  it('çalışan, çalışan ekleyip çıkaramaz', async () => {
    expect(await removeDealerEmployee(worker.client, dealerId, owner.id)).toEqual({
      ok: false,
      error: 'not_owner',
    });
  });

  it('sahip çalışanı çıkarır; çalışanın erişimi hemen kesilir', async () => {
    expect(await removeDealerEmployee(owner.client, dealerId, worker.id)).toEqual({ ok: true });
    expect(await getMyDealerMemberships(worker.client, worker.id)).toEqual([]);
    expect(await getDealerInfo(worker.client, dealerId)).toBeNull();
    expect((await listDealerMembers(owner.client, dealerId)).length).toBe(1);
  });

  it('daveti geri alma ve bayiden kendi ayrılma', async () => {
    expect((await addDealerEmployee(owner.client, dealerId, worker.memberNo)).ok).toBe(true);
    const [p] = await listPendingInvitations(owner.client, dealerId);
    expect(await cancelInvitation(owner.client, p!.id)).toEqual({ ok: true });
    expect(await listMyInvitations(worker.client)).toEqual([]);
    expect((await addDealerEmployee(owner.client, dealerId, worker.memberNo)).ok).toBe(true);
    const [inv] = await listMyInvitations(worker.client);
    expect((await respondInvitation(worker.client, inv!.id, true)).ok).toBe(true);
    expect(await leaveDealer(owner.client)).toEqual({ ok: false, error: 'cannot_remove_owner' });
    expect(await leaveDealer(worker.client)).toEqual({ ok: true });
    expect(await getMyDealerMemberships(worker.client, worker.id)).toEqual([]);
    expect(await getDealerInfo(worker.client, dealerId)).toBeNull();
  });
});
