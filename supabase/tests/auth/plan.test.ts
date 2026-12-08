/**
 * Faz 7 — Gübreleme planlaması, gerçek Supabase'e karşı (mobil/web'in kullandığı fonksiyonlarla):
 * yaz → taslak düzenle → gönder → yeni sürüm → listeler/arama → iptal → İptal Edilenler; izolasyon;
 * anlık güncelleme (başka cihaz yenilemeden haber alır).
 */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { istanbulToday, addDays, buildWhatsAppText, planStatus, type DraftStage } from '@savran/shared';
import { tr } from '@savran/i18n';
import {
  cancelPlan,
  createFarmer,
  createField,
  createSupabase,
  getPlanDetail,
  listFieldVisits,
  listPlans,
  listProducts,
  listVisitsForField,
  savePlanDraft,
  recordWhatsAppShare,
  sendPlanToFarmer,
  toDraftStages,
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

describe('Gübreleme planlaması', () => {
  let A: Awaited<ReturnType<typeof dealer>>;
  let B: Awaited<ReturnType<typeof dealer>>;
  let employee: Awaited<ReturnType<typeof signedIn>>;
  let farmerUser: Awaited<ReturnType<typeof signedIn>>;
  const farmerName = `Şükrü Öztürk ${run}`;
  let fieldId = '';
  let planId = '';
  let stages: DraftStage[] = [];
  const today = istanbulToday();

  beforeAll(async () => {
    [A, B, employee, farmerUser] = await Promise.all([
      dealer(`A ${run}`),
      dealer(`B ${run}`),
      signedIn('Ayşe Çalışan'),
      signedIn('Şükrü Çiftçi'),
    ]);
    await admin
      .from('dealer_members')
      .insert({ dealer_id: A.dealerId, user_id: employee.userId, role: 'employee' });
    const f = await createFarmer(A.client, A.dealerId, {
      fullName: farmerName,
      phone: '05551112233',
      village: '',
      district: '',
    });
    if (!f.ok) throw new Error('çiftçi eklenemedi');
    await admin
      .from('farmer_links')
      .insert({ farmer_id: f.farmer.id, dealer_id: A.dealerId, user_id: farmerUser.userId });
    const fl = await createField(A.client, A.dealerId, f.farmer.id, {
      name: 'Domates Serası',
      areaDecare: 5,
      crop: 'Domates',
      variety: '',
      plantedOn: null,
      notes: '',
    });
    if (!fl.ok) throw new Error('arazi eklenemedi');
    fieldId = fl.field.id;
    const products = await listProducts(employee.client);
    const p = (name: string) => products.find((x) => x.displayName === name)!;
    stages = [
      {
        items: [
          { productId: p('20-20-20').id, productName: '20-20-20', dose: 2, unit: 'kg' },
          { productId: p('Kalsiyum nitrat').id, productName: 'Kalsiyum nitrat', dose: 3, unit: 'kg' },
        ],
      },
      {
        items: [
          { productId: p('16-8-24').id, productName: '16-8-24', dose: 2.5, unit: 'kg', brand: 'Marka' },
        ],
      },
    ];
  });

  afterAll(async () => {
    await Promise.all([A, B, employee, farmerUser].map((u) => u?.client.removeAllChannels()));
  });

  it('çalışan plan yazar: Sürüm 1 taslak; sulamalar ve dekara miktarlar kaydedilir', async () => {
    const r = await savePlanDraft(employee.client, {
      dealerId: A.dealerId,
      fieldId,
      note: 'Sabah erken verin',
      stages,
    });
    expect(r).toMatchObject({ ok: true, versionNo: 1 });
    if (!r.ok) return;
    planId = r.planId;
    const d = await getPlanDetail(A.client, planId);
    expect(d).toMatchObject({
      fieldName: 'Domates Serası',
      farmerName,
      crop: 'Domates',
      areaDecare: 5,
      status: 'active',
    });
    expect(d!.version).toMatchObject({
      versionNo: 1,
      note: 'Sabah erken verin',
      lockedAt: null,
      authorName: 'Ayşe Çalışan',
    });
    expect(
      d!.stages.map((s) => [s.stageNo, s.items.map((i) => `${i.productName}:${i.dose}${i.unit}`)]),
    ).toEqual([
      [1, ['20-20-20:2kg', 'Kalsiyum nitrat:3kg']],
      [2, ['16-8-24:2.5kg']],
    ]);
    expect(d!.stages[1]!.items[0]!.brand).toBe('Marka');
  });

  it('Planlar ekranı: sahip, çalışanın bugün yazdığı planı görür; satırda yazan ve durum', async () => {
    const list = await listPlans(A.client, { dealerId: A.dealerId, day: today });
    const row = list.find((x) => x.planId === planId);
    expect(row).toMatchObject({
      farmerName,
      fieldName: 'Domates Serası',
      crop: 'Domates',
      authorName: 'Ayşe Çalışan',
    });
    expect(planStatus(row!)).toBe('draft');
    expect(await listPlans(A.client, { dealerId: A.dealerId, day: addDays(today, -1) })).toEqual([]);
  });

  it('yeni plan yazılınca araziye ziyaret sayılır (ziyaret eden = yazan); başka bayi ve çiftçi görmez', async () => {
    const [v] = await listFieldVisits(A.client, { dealerId: A.dealerId, query: 'sukru' });
    expect(v).toMatchObject({ fieldId, visitCount: 1, lastVisitorName: 'Ayşe Çalışan' });
    expect(v!.lastVisitAt).not.toBeNull();
    expect(await listFieldVisits(A.client, { dealerId: A.dealerId, filter: 'never' })).toEqual([]);
    const history = await listVisitsForField(A.client, fieldId);
    expect(history).toHaveLength(1);
    expect(history[0]!.visitorName).toBe('Ayşe Çalışan');
    expect(await listFieldVisits(B.client, { dealerId: A.dealerId })).toEqual([]);
    expect(await listVisitsForField(B.client, fieldId)).toEqual([]);
    expect(await listVisitsForField(farmerUser.client, fieldId)).toEqual([]);
  });

  it('çiftçi taslağı göremez', async () => {
    expect(await listPlans(farmerUser.client, { asFarmer: true })).toEqual([]);
    expect(await getPlanDetail(farmerUser.client, planId)).toBeNull();
  });

  it('başka bayi planı göremez, arayamaz, yazamaz', async () => {
    expect(await listPlans(B.client, { dealerId: A.dealerId, query: 'sukru' })).toEqual([]);
    expect(await getPlanDetail(B.client, planId)).toBeNull();
    const r = await savePlanDraft(B.client, {
      dealerId: A.dealerId,
      planId,
      baseVersionNo: 1,
      note: '',
      stages,
    });
    expect(r).toEqual({ ok: false, error: 'not_found' });
    expect(await cancelPlan(B.client, planId)).toEqual({ ok: false, error: 'not_allowed' });
  });

  it('taslak düzenlenir (aynı sürüm), sonra çiftçiye gönderilir ve kilitlenir', async () => {
    const d = await getPlanDetail(A.client, planId);
    const edited = toDraftStages(d!);
    edited[0]!.items[0]!.dose = 2.25;
    const r = await savePlanDraft(A.client, {
      dealerId: A.dealerId,
      planId,
      baseVersionNo: 1,
      note: '',
      stages: edited,
    });
    expect(r).toMatchObject({ ok: true, versionNo: 1 });
    expect(
      await sendPlanToFarmer(A.client, { dealerId: A.dealerId, planId, versionId: d!.version.id }),
    ).toEqual({ ok: true });
    const after = await getPlanDetail(A.client, planId);
    expect(after!.version.lockedAt).not.toBeNull();
    expect(after!.version.note).toBeNull();
    expect(after!.stages[0]!.items[0]!.dose).toBe(2.25);
  });

  it("çiftçi gönderilen planı Planlarım'da görür (bayi adıyla)", async () => {
    const mine = await listPlans(farmerUser.client, { asFarmer: true });
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ planId, dealerName: `A ${run}`, versionNo: 1, authorName: null });
    const d = await getPlanDetail(farmerUser.client, planId);
    expect(d!.stages).toHaveLength(2);
  });

  it("gönderilmiş plan düzenlenince Sürüm 2 açılır; çiftçi gönderilene kadar Sürüm 1'i görür", async () => {
    const d = await getPlanDetail(employee.client, planId);
    const edited = toDraftStages(d!);
    edited.push({ items: [{ ...edited[0]!.items[0]!, dose: 1 }] });
    const r = await savePlanDraft(employee.client, {
      dealerId: A.dealerId,
      planId,
      baseVersionNo: 1,
      note: 'Güncel',
      stages: edited,
    });
    expect(r).toMatchObject({ ok: true, versionNo: 2 });
    const v1 = await getPlanDetail(A.client, planId, 1);
    expect(v1!.stages).toHaveLength(2);
    expect((await getPlanDetail(A.client, planId))!.stages).toHaveLength(3);
    expect((await getPlanDetail(farmerUser.client, planId))!.version.versionNo).toBe(1);

    // Eski ekrandan (Sürüm 1'e göre) kayıt üzerine yazılmaz.
    const stale = await savePlanDraft(A.client, {
      dealerId: A.dealerId,
      planId,
      baseVersionNo: 1,
      note: '',
      stages,
    });
    expect(stale).toEqual({ ok: false, error: 'plan_stale' });

    const v2 = (await getPlanDetail(A.client, planId))!.version;
    expect(await sendPlanToFarmer(A.client, { dealerId: A.dealerId, planId, versionId: v2.id })).toEqual({
      ok: true,
    });
    const farmerView = await getPlanDetail(farmerUser.client, planId);
    expect(farmerView!.version.versionNo).toBe(2);
    expect(farmerView!.versions.map((v) => v.versionNo)).toEqual([2, 1]);
  });

  it('WhatsApp ile Paylaş: kayıt "WhatsApp\'ta paylaşıldı" yapar; güncellenmiş planın metni GÜNCELLENDİ ile başlar', async () => {
    const d = (await getPlanDetail(employee.client, planId))!;
    expect(
      await recordWhatsAppShare(B.client, { dealerId: A.dealerId, planId, versionId: d.version.id }),
    ).toMatchObject({ ok: false });
    expect(
      await recordWhatsAppShare(employee.client, { dealerId: A.dealerId, planId, versionId: d.version.id }),
    ).toEqual({ ok: true });
    const after = (await getPlanDetail(A.client, planId))!;
    expect(planStatus(after.version)).toBe('sent_shared');
    const row = (await listPlans(A.client, { dealerId: A.dealerId, query: 'sukru' })).find(
      (x) => x.planId === planId,
    );
    expect(row && planStatus(row)).toBe('sent_shared');

    const text = buildWhatsAppText(
      {
        farmerName: after.farmerName ?? '',
        fieldName: after.fieldName,
        crop: after.crop,
        areaDecare: after.areaDecare,
        dealerName: after.dealerName,
        versionNo: after.version.versionNo,
        note: after.version.note,
        stages: after.stages,
      },
      tr.whatsapp,
      tr.plan.stage,
    );
    expect(text.startsWith('GÜNCELLENDİ\n\nMerhaba ')).toBe(true);
    expect(text).not.toContain('Sürüm');
    expect(text).toContain('3. Sulama');
    expect(text).toMatch(/kg\/dekar|L\/dekar/);
    expect(text).not.toMatch(/toplam|çuval/i);
  });

  it('çiftçi adıyla arama (Türkçe karaktersiz, eski tarihler dahil)', async () => {
    const found = await listPlans(A.client, {
      dealerId: A.dealerId,
      day: addDays(today, -30),
      query: 'SUKRU ozturk',
    });
    expect(found.map((x) => x.planId)).toEqual([planId]);
  });

  it('başka cihaz plan değişikliğini anında alır (Realtime, RLS)', async () => {
    const got: string[] = [];
    const bGot: string[] = [];
    // Abonelik veritabanına bağlandığında ("postgres_changes ok") hazır sayılır (mobil useLiveTable ile aynı).
    const subscribe = (client: typeof A.client, name: string, sink: string[]) =>
      new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`${name}: abonelik zaman aşımı`)), 20000);
        client
          .channel(`${name}-${run}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'fertilization_plans' }, (p) =>
            sink.push((p.new as { status?: string }).status ?? ''),
          )
          .on('system', {}, (p: { extension?: string; status?: string }) => {
            if (p?.extension === 'postgres_changes' && p?.status === 'ok') {
              clearTimeout(timer);
              resolve();
            }
          })
          .subscribe();
      });
    await Promise.all([subscribe(A.client, 'a', got), subscribe(B.client, 'b', bGot)]);
    expect(await cancelPlan(employee.client, planId)).toEqual({ ok: true });
    for (let i = 0; i < 50 && got.length === 0; i++) await new Promise((r) => setTimeout(r, 200));
    expect(got).toContain('cancelled');
    await new Promise((r) => setTimeout(r, 500));
    expect(bGot).toEqual([]);
  });

  it("iptal edilen plan listede/aramada yok, İptal Edilenler'de var; düzenlenemez, gönderilemez", async () => {
    expect(
      (await listPlans(A.client, { dealerId: A.dealerId, day: today })).map((x) => x.planId),
    ).not.toContain(planId);
    expect(await listPlans(A.client, { dealerId: A.dealerId, query: 'sukru' })).toEqual([]);
    const cancelled = await listPlans(A.client, { dealerId: A.dealerId, day: today, cancelled: true });
    expect(cancelled).toHaveLength(1);
    expect(cancelled[0]).toMatchObject({ planId, cancelledByName: 'Ayşe Çalışan' });
    expect(await listPlans(A.client, { dealerId: A.dealerId, query: 'şükrü', cancelled: true })).toHaveLength(
      1,
    );

    const d = await getPlanDetail(A.client, planId);
    expect(d!.status).toBe('cancelled');
    expect(
      await savePlanDraft(A.client, { dealerId: A.dealerId, planId, baseVersionNo: 2, note: '', stages }),
    ).toEqual({
      ok: false,
      error: 'plan_cancelled',
    });
    expect(await cancelPlan(A.client, planId)).toEqual({ ok: false, error: 'not_allowed' });

    expect(await listPlans(farmerUser.client, { asFarmer: true })).toEqual([]);
    expect(await listPlans(farmerUser.client, { asFarmer: true, cancelled: true })).toHaveLength(1);
  });
});
