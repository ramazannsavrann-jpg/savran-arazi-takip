// Anlık senkron (KARARLAR madde 19) — yerel Supabase üzerinde uçtan uca test.
//
// Senaryo: Bayi A'nın iki cihazı (ör. Android ve web) ve Bayi B'nin bir cihazı aynı tabloları dinler.
// A sahibi bir cihazdan gübreleme planı yazar →
//   * A çalışanının cihazı olayı YENİLEMEDEN alır,
//   * B bayisinin cihazı HİÇBİR olay almaz (RLS),
//   * plan gönderilince bağlı çiftçinin cihazı sürümü alır.
//
// Çalıştırma: npx supabase start && npm run test:realtime
// Yerel anahtarlar `supabase status` ile okunur (yerel demo anahtarları; gerçek proje anahtarı değil).
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8' }).replace(/^[^{]*/, ''),
);
const URL = status.API_URL;
const PUBLIC_KEY = status.PUBLISHABLE_KEY ?? status.ANON_KEY;
const ADMIN_KEY = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY;

const admin = createClient(URL, ADMIN_KEY, { auth: { persistSession: false } });
const run = randomUUID().slice(0, 8);
const PASSWORD = `Test-${randomUUID()}`;
const clients = [];

async function makeUser(label) {
  const email = `${label}-${run}@test.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: label },
  });
  if (error) throw error;
  const client = createClient(URL, PUBLIC_KEY, { auth: { persistSession: false } });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInError) throw signInError;
  clients.push(client);
  return { id: data.user.id, client };
}

function must({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

/** Tabloları dinler; gelen olayları toplar. */
async function listen(client, name, tables) {
  const events = [];
  let channel = client.channel(`${name}-${run}`);
  for (const table of tables) {
    channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, (payload) =>
      events.push(payload),
    );
  }
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${name}: abonelik zaman aşımı`)), 15000);
    channel.subscribe((s, err) => {
      if (s === 'SUBSCRIBED') {
        clearTimeout(timer);
        resolve();
      } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') {
        clearTimeout(timer);
        reject(err ?? new Error(`${name}: ${s}`));
      }
    });
  });
  return events;
}

/**
 * `supabase db reset` konteynerleri yeniden başlatır; Realtime birkaç saniye sonra hazır olur.
 * Bozuk sokete takılmamak için her denemede YENİ bir istemciyle abone olmayı dener (en çok 90 sn).
 */
async function waitForRealtime() {
  const deadline = Date.now() + 90000;
  for (let i = 1; Date.now() < deadline; i += 1) {
    const probe = createClient(URL, ADMIN_KEY, { auth: { persistSession: false } });
    const state = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve('TIMEOUT'), 5000);
      probe
        .channel(`hazirlik-${run}-${i}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dealers' }, () => {})
        .subscribe((s) => {
          if (s !== 'CLOSED') {
            clearTimeout(timer);
            resolve(s);
          }
        });
    });
    await probe.removeAllChannels();
    if (state === 'SUBSCRIBED') return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Realtime sunucusu 90 sn içinde hazır olmadı');
}

async function waitFor(predicate, ms = 10000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (predicate()) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
}

let A, Aemp, B, farmerUser, dealerA, dealerB, farmerA, farmerB, fieldA;

before(async () => {
  await waitForRealtime();
  [A, Aemp, B, farmerUser] = await Promise.all([
    makeUser('a-sahip'),
    makeUser('a-calisan'),
    makeUser('b-sahip'),
    makeUser('ciftci'),
  ]);
  // Bayi kurulumu Faz 3'te başvuru akışıyla yapılacak; burada sunucu anahtarıyla hazırlanır.
  [dealerA, dealerB] = must(
    await admin
      .from('dealers')
      .insert([
        { name: `A Tarım ${run}`, status: 'active' },
        { name: `B Tarım ${run}`, status: 'active' },
      ])
      .select('id'),
  ).map((d) => d.id);
  must(
    await admin.from('dealer_members').insert([
      { dealer_id: dealerA, user_id: A.id, role: 'owner' },
      { dealer_id: dealerA, user_id: Aemp.id, role: 'employee' },
      { dealer_id: dealerB, user_id: B.id, role: 'owner' },
    ]),
  );
  // A sahibi kendi cihazından çiftçi ve arazi ekler (RLS ile).
  farmerA = must(
    await A.client
      .from('farmers')
      .insert({ dealer_id: dealerA, full_name: 'Ahmet Yılmaz', phone: '05550001122' })
      .select('id')
      .single(),
  ).id;
  fieldA = must(
    await A.client
      .from('fields')
      .insert({
        dealer_id: dealerA,
        farmer_id: farmerA,
        name: 'Domates Serası',
        area_decare: 5,
        crop: 'Domates',
      })
      .select('id')
      .single(),
  ).id;
  must(
    await admin
      .from('farmer_links')
      .insert({ farmer_id: farmerA, dealer_id: dealerA, user_id: farmerUser.id }),
  );
  farmerB = must(
    await B.client
      .from('farmers')
      .insert({ dealer_id: dealerB, full_name: 'Bayram Kaya', phone: '05550003344' })
      .select('id')
      .single(),
  ).id;
});

/**
 * Isınma: yeni kurulan yığında Realtime aboneliği birkaç saniye geç devreye girebilir.
 * Her dinleyici kendi bayisinin çiftçi kaydındaki değişikliği alana kadar (en çok 30 sn)
 * küçük bir güncelleme tekrarlanır. Böylece asıl kontrol "abonelik hazır değildi" yüzünden
 * yanlışlıkla geçmez/kalmaz. Isınma olayları sonra temizlenir.
 */
async function warmUp(listeners) {
  const deadline = Date.now() + 30000;
  let i = 0;
  while (Date.now() < deadline) {
    i += 1;
    must(
      await A.client
        .from('farmers')
        .update({ village: `Isınma ${i}` })
        .eq('id', farmerA),
    );
    must(
      await B.client
        .from('farmers')
        .update({ village: `Isınma ${i}` })
        .eq('id', farmerB),
    );
    const ready = await waitFor(
      () => listeners.every((l) => l.events.some((e) => e.table === 'farmers')),
      1500,
    );
    if (ready) {
      for (const l of listeners) l.events.length = 0;
      return;
    }
  }
  throw new Error('Realtime abonelikleri 30 sn içinde hazır olmadı');
}

after(async () => {
  await Promise.all(clients.map((c) => c.removeAllChannels()));
});

test('Bir cihazda yazılan plan aynı bayinin diğer cihazında anında görünür, başka bayiye gitmez', async () => {
  const tables = [
    'farmers',
    'fertilization_plans',
    'plan_versions',
    'plan_stages',
    'plan_items',
    'plan_shares',
  ];
  const empEvents = await listen(Aemp.client, 'a-calisan', tables);
  const bEvents = await listen(B.client, 'b-sahip', tables);
  const farmerEvents = await listen(farmerUser.client, 'ciftci', [
    'farmers',
    'fertilization_plans',
    'plan_versions',
  ]);
  await warmUp([{ events: empEvents }, { events: bEvents }, { events: farmerEvents }]);

  // A sahibi (ör. Android) plan yazar: plan → sürüm → 1. Sulama → kalem.
  const planId = randomUUID();
  const versionId = randomUUID();
  const stageId = randomUUID();
  must(
    await A.client.from('fertilization_plans').insert({
      id: planId,
      dealer_id: dealerA,
      farmer_id: farmerA,
      field_id: fieldA,
      crop: 'Domates',
    }),
  );
  must(await A.client.from('plan_versions').insert({ id: versionId, dealer_id: dealerA, plan_id: planId }));
  must(
    await A.client
      .from('plan_stages')
      .insert({ id: stageId, dealer_id: dealerA, version_id: versionId, stage_no: 1 }),
  );
  must(
    await A.client.from('plan_items').insert({
      dealer_id: dealerA,
      version_id: versionId,
      stage_id: stageId,
      product_name: '20-20-20',
      dose_per_decare: 2.5,
      unit: 'kg',
    }),
  );

  const gotPlan = await waitFor(() =>
    empEvents.some((e) => e.table === 'plan_items' && e.new?.version_id === versionId),
  );
  assert.ok(gotPlan, 'A çalışanının cihazı planı ve kalemini anında almalı');
  const item = empEvents.find((e) => e.table === 'plan_items').new;
  assert.equal(Number(item.dose_per_decare), 2.5);
  assert.ok(empEvents.some((e) => e.table === 'fertilization_plans' && e.new?.id === planId));

  // Taslak, çiftçiye gitmez.
  assert.equal(farmerEvents.length, 0, 'Taslak plan çiftçiye gitmemeli');

  // Plan uygulamadan çiftçiye gönderilir → sürüm kilitlenir, çiftçi sürümü alır.
  must(
    await A.client.from('plan_shares').insert({
      dealer_id: dealerA,
      plan_id: planId,
      version_id: versionId,
      channel: 'app',
    }),
  );
  const gotLock = await waitFor(() =>
    empEvents.some((e) => e.table === 'plan_versions' && e.eventType === 'UPDATE' && e.new?.sent_at),
  );
  assert.ok(gotLock, 'A çalışanı "Gönderildi" durumunu anında görmeli');
  const farmerGot = await waitFor(() =>
    farmerEvents.some((e) => e.table === 'plan_versions' && e.new?.id === versionId && e.new?.locked_at),
  );
  assert.ok(farmerGot, 'Bağlı çiftçi gönderilen planı anında almalı');

  // Diğer bayi hiçbir olay almamalı (biraz bekleyip kontrol et).
  await new Promise((r) => setTimeout(r, 2000));
  assert.equal(bEvents.length, 0, `B bayisi A'nın olaylarını almamalı (gelen: ${bEvents.length})`);
});

test('private şeması API üzerinden çağrılamaz', async () => {
  const res = await fetch(`${URL}/rest/v1/rpc/my_dealer_ids`, {
    method: 'POST',
    headers: {
      apikey: PUBLIC_KEY,
      'Content-Type': 'application/json',
      'Content-Profile': 'private',
      Authorization: `Bearer ${(await A.client.auth.getSession()).data.session.access_token}`,
    },
    body: '{}',
  });
  assert.ok(res.status >= 400, `private şeması REST'e kapalı olmalı (durum: ${res.status})`);
});

test('Giriş yapmamış kullanıcı API üzerinden veri okuyamaz', async () => {
  const anon = createClient(URL, PUBLIC_KEY, { auth: { persistSession: false } });
  const { data, error } = await anon.from('fertilization_plans').select('id');
  assert.ok(error || (data ?? []).length === 0, 'anon plan okuyamamalı');
});
