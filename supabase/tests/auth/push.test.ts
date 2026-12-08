/**
 * Faz 11 — push bildirim kuralı, gerçek Supabase (Auth + RLS) üzerinde: plan gönderilince bağlı çiftçi
 * hesabına bildirim kaydı; WhatsApp ve 24 saat içindeki düzeltme sessiz; cihaz kaydı.
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  createFarmer,
  createField,
  createLinkCode,
  createSupabase,
  getPlanDetail,
  listProducts,
  recordWhatsAppShare,
  redeemLinkCode,
  registerPushToken,
  savePlanDraft,
  sendDealerMessage,
  listMyMessages,
  markMessagesRead,
  sendPlanToFarmer,
  unregisterPushToken,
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

describe('Push bildirimleri', () => {
  let A: Awaited<ReturnType<typeof dealer>>;
  let farmerUser: Awaited<ReturnType<typeof signedIn>>;
  let fieldId = '';
  let productId = '';

  beforeAll(async () => {
    [A, farmerUser] = await Promise.all([dealer(`A ${run}`), signedIn('Hasan Çiftçi')]);
    const f = await createFarmer(A.client, A.dealerId, {
      fullName: `Hasan ${run}`,
      phone: '05551110000',
      village: '',
      district: '',
    });
    if (!f.ok) throw new Error('çiftçi');
    const code = await createLinkCode(A.client, f.farmer.id);
    if (!code.ok) throw new Error('kod');
    expect(await redeemLinkCode(farmerUser.client, code.code)).toMatchObject({ ok: true });
    const fl = await createField(A.client, A.dealerId, f.farmer.id, {
      name: 'Domates Serası',
      areaDecare: 5,
      crop: 'Domates',
      variety: '',
      plantedOn: null,
      notes: '',
    });
    if (!fl.ok) throw new Error('arazi');
    fieldId = fl.field.id;
    productId = (await listProducts(A.client)).find((p) => p.displayName === '20-20-20')!.id;
  });

  const myNotifications = async () => {
    const { data } = await farmerUser.client
      .from('notifications')
      .select('title, body, plan_id, sent_at')
      .order('created_at');
    return data ?? [];
  };

  it('ilk gönderimde bayi adıyla bildirim; WhatsApp ve 24 saat içindeki düzeltme sessiz', async () => {
    const s = await savePlanDraft(A.client, {
      dealerId: A.dealerId,
      fieldId,
      note: '',
      stages: [{ items: [{ productId, productName: '20-20-20', dose: 2, unit: 'kg' }] }],
    });
    if (!s.ok) throw new Error('plan');
    const d1 = (await getPlanDetail(A.client, s.planId))!;
    expect(
      await recordWhatsAppShare(A.client, {
        dealerId: A.dealerId,
        planId: s.planId,
        versionId: d1.version.id,
      }),
    ).toEqual({ ok: true });
    expect(await myNotifications()).toEqual([]);

    const s2 = await savePlanDraft(A.client, {
      dealerId: A.dealerId,
      planId: s.planId,
      baseVersionNo: 1,
      note: '',
      stages: [{ items: [{ productId, productName: '20-20-20', dose: 3, unit: 'kg' }] }],
    });
    if (!s2.ok) throw new Error('düzenleme');
    const d2 = (await getPlanDetail(A.client, s.planId))!;
    expect(
      await sendPlanToFarmer(A.client, { dealerId: A.dealerId, planId: s.planId, versionId: d2.version.id }),
    ).toEqual({ ok: true });
    expect(await myNotifications()).toEqual([
      {
        title: `A ${run}`,
        body: 'Yeni gübreleme planlamanız hazır. Domates Serası',
        plan_id: s.planId,
        sent_at: null,
      },
    ]);

    const s3 = await savePlanDraft(A.client, {
      dealerId: A.dealerId,
      planId: s.planId,
      baseVersionNo: 2,
      note: '',
      stages: [{ items: [{ productId, productName: '20-20-20', dose: 4, unit: 'kg' }] }],
    });
    if (!s3.ok) throw new Error('düzenleme 2');
    const d3 = (await getPlanDetail(A.client, s.planId))!;
    expect(
      await sendPlanToFarmer(A.client, { dealerId: A.dealerId, planId: s.planId, versionId: d3.version.id }),
    ).toEqual({ ok: true });
    expect(await myNotifications()).toHaveLength(1);
    const { data: own } = await A.client.from('notifications').select('id');
    expect(own).toEqual([]);
  });

  it('cihaz kaydı: çiftçi kendi cihazını kaydeder, çıkışta kapatır', async () => {
    const token = `ExponentPushToken[${run}xxxxxx]`;
    await registerPushToken(farmerUser.client, token, 'android');
    const { data } = await farmerUser.client.from('push_tokens').select('token, disabled_at');
    expect(data).toEqual([{ token, disabled_at: null }]);
    await unregisterPushToken(farmerUser.client, token);
    const { data: after } = await farmerUser.client.from('push_tokens').select('disabled_at');
    expect(after?.[0]?.disabled_at).not.toBeNull();
    const { data: other } = await A.client.from('push_tokens').select('token');
    expect(other).toEqual([]);
  });

  it('bayi mesajı: bağlı çiftçiye gider, çiftçi okur ve okundu işaretler; boş/uzun reddedilir', async () => {
    const { data: link } = await A.client.from('farmer_links').select('farmer_id').limit(1).single();
    const farmerId = link!.farmer_id;
    expect(await sendDealerMessage(A.client, farmerId, '  Yarın   uğrayacağım ')).toEqual({
      ok: true,
      recipients: 1,
    });
    expect(await sendDealerMessage(A.client, farmerId, '   ')).toEqual({ ok: false, error: 'empty' });
    expect(await sendDealerMessage(A.client, farmerId, 'x'.repeat(301))).toEqual({
      ok: false,
      error: 'too_long',
    });
    expect(await sendDealerMessage(farmerUser.client, farmerId, 'x')).toEqual({
      ok: false,
      error: 'not_allowed',
    });
    const inbox = await listMyMessages(farmerUser.client);
    expect(inbox.map((m) => [m.dealerName, m.text, m.readAt])).toEqual([
      [`A ${run}`, 'Yarın uğrayacağım', null],
    ]);
    await markMessagesRead(
      farmerUser.client,
      inbox.map((m) => m.id),
    );
    expect((await listMyMessages(farmerUser.client))[0]!.readAt).not.toBeNull();
  });
});
