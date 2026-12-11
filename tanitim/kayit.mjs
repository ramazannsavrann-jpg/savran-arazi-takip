// Tanıtım videosu için gerçek uygulama ekranlarını kaydeder (kurgusal demo verisiyle, yerel CI veritabanında).
// Hikâye: ziraat mühendisi Emre Aydın sabah Hasan Demir'in serasına gider, gübreleme planı yazar, çiftçiye gönderir.
// Çıktı: tanitim/cikti/*.png (1170x2532), tanitim/cikti/video/*.webm, tanitim/cikti/rapor.txt
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const OUT = 'tanitim/cikti';
execSync(`rm -rf ${OUT} && mkdir -p ${OUT}/video`);
const APP = process.env.E2E_APP ?? 'http://localhost:8081';
const PW = 'Demo12345';
const log = [];
let n = 0;

const browser = await chromium.launch();
const ctxOpts = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  locale: 'tr-TR',
  timezoneId: 'Europe/Istanbul',
  geolocation: { latitude: 36.3812, longitude: 30.2741, accuracy: 5 },
  permissions: ['geolocation'],
  recordVideo: { dir: `${OUT}/video`, size: { width: 780, height: 1688 } },
};
const v = (loc) => loc.filter({ visible: true });
const pause = (p, ms = 900) => p.waitForTimeout(ms);

async function shot(p, name, opts = {}) {
  await pause(p, 700);
  const file = `${OUT}/${String(++n).padStart(2, '0')}-${name}.png`;
  await p.screenshot({ path: file, ...opts });
  log.push(`EKRAN ${file}`);
}
async function beat(name, fn) {
  try {
    await fn();
    log.push(`TAMAM ${name}`);
  } catch (e) {
    log.push(`HATA  ${name}: ${String(e.message).split('\n')[0]}`);
  }
}
async function typeSlow(loc, text) {
  await loc.click();
  await loc.fill('');
  await loc.pressSequentially(text, { delay: 70 });
}
async function signIn(p, role, email) {
  await p.goto(APP);
  await v(p.getByText(role === 'dealer' ? 'Bayi girişi' : 'Çiftçi girişi')).first().waitFor({ timeout: 240000 });
  await shot(p, role === 'dealer' ? 'rol-secimi' : 'ciftci-rol-secimi');
  await v(p.getByText(role === 'dealer' ? 'Bayi girişi' : 'Çiftçi girişi')).first().click();
  await typeSlow(v(p.getByLabel('E-posta adresiniz')).first(), email);
  await typeSlow(v(p.getByLabel('Şifreniz')).first(), PW);
  await shot(p, role === 'dealer' ? 'giris' : 'ciftci-giris');
  await v(p.getByRole('button', { name: 'Giriş yap', exact: true })).first().click();
}
const tab = (p, name) => v(p.getByRole('tab', { name, exact: true })).first().click();

// ------------------------------------------------------------------ Mühendis (bayi) telefonu

// Hikâye sabah 9'da geçer: CI gün içinde herhangi bir saatte çalıştığı için plan saatleri İstanbul'da 09:16'dan
// başlayıp 10'ar dakika arayla sıralanır (yalnız bu geçici CI veritabanında; kurgusal veri).
function sabahSaati() {
  const sql = `set session_replication_role = replica;
with r as (select id, ((now() at time zone 'Europe/Istanbul')::date + time '09:06'
  + row_number() over (order by created_at) * interval '10 min') at time zone 'Europe/Istanbul' as t from public.plan_versions)
update public.plan_versions v set created_at = r.t,
  locked_at = case when v.locked_at is null then null else r.t + interval '1 min' end,
  sent_at = case when v.sent_at is null then null else r.t + interval '1 min' end,
  whatsapp_shared_at = case when v.whatsapp_shared_at is null then null else r.t + interval '2 min' end
from r where r.id = v.id;
update public.fertilization_plans p set created_at = (select min(created_at) from public.plan_versions v where v.plan_id = p.id);`;
  execSync('docker exec -i supabase_db_savran-arazi-takip psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1', { input: sql });
}

await beat('Plan saatleri sabaha', async () => sabahSaati());
const dctx = await browser.newContext(ctxOpts);
const d = await dctx.newPage();

await beat('Giriş', async () => {
  await signIn(d, 'dealer', 'emre@demo.local');
  await v(d.getByRole('tab', { name: 'Planlar', exact: true })).first().waitFor({ timeout: 30000 });
  await pause(d, 1500);
  await shot(d, 'planlar-ana');
});
await beat('Ziyaret listesi', async () => {
  await tab(d, 'Ziyaret');
  await pause(d, 1500);
  await shot(d, 'ziyaret');
});
await beat('Harita', async () => {
  await d.goto(`${APP}/dealer/map`);
  await pause(d, 6000);
  await shot(d, 'harita');
});
await beat('Çiftçiler', async () => {
  await d.goto(`${APP}/dealer/farmers`);
  await v(d.getByText('Hasan Demir')).first().waitFor({ timeout: 20000 });
  await shot(d, 'ciftciler');
  await v(d.getByText('Hasan Demir')).first().click();
  await v(d.getByText('Yukarı Sera')).first().waitFor({ timeout: 15000 });
  await shot(d, 'ciftci-hasan');
});
await beat('Arazi', async () => {
  await v(d.getByText('Yukarı Sera')).first().click();
  await v(d.getByText('Gübreleme planı yaz')).first().waitFor({ timeout: 15000 });
  await pause(d, 2500);
  await shot(d, 'arazi');
});
await beat('Plan: 1. Sulama gübre seçimi', async () => {
  await v(d.getByText('Gübreleme planı yaz')).first().click();
  await v(d.getByText('Yeni gübreleme planı')).first().waitFor({ timeout: 15000 });
  await shot(d, 'yeni-plan');
  await v(d.getByRole('button', { name: 'Gübre ekle' })).first().click();
  await v(d.getByText(/1\. Sulama için gübre seçin/)).first().waitFor({ timeout: 10000 });
  await shot(d, 'katalog');
  await typeSlow(v(d.getByLabel('Gübre ara')).first(), 'kalsiyum');
  await v(d.getByRole('checkbox', { name: /Kalsiyum nitrat/ })).first().click();
  await typeSlow(v(d.getByLabel('Gübre ara')).first(), '20-20-20');
  await v(d.getByRole('checkbox', { name: /20-20-20/ })).first().click();
  await shot(d, 'katalog-secim');
  await v(d.getByRole('button', { name: '2 gübreyi 1. Sulamaya ekle' })).click();
});
await beat('Plan: dekara miktarlar', async () => {
  await typeSlow(v(d.getByLabel(/Kalsiyum nitrat.*: Dekara miktar/)).first(), '3');
  await typeSlow(v(d.getByLabel('20-20-20: Dekara miktar')).first(), '2,5');
  await shot(d, 'miktarlar');
});
await beat('Plan: 2. Sulama', async () => {
  await v(d.getByRole('button', { name: 'Sulama ekle' })).first().click();
  await v(d.getByRole('button', { name: 'Gübre ekle' })).last().click();
  await v(d.getByText(/2\. Sulama için gübre seçin/)).first().waitFor({ timeout: 10000 });
  await typeSlow(v(d.getByLabel('Gübre ara')).first(), 'potasyum');
  await v(d.getByRole('checkbox', { name: /Potasyum nitrat/ })).first().click();
  await v(d.getByRole('button', { name: '1 gübreyi 2. Sulamaya ekle' })).click();
  await typeSlow(v(d.getByLabel(/Potasyum nitrat.*: Dekara miktar/)).first(), '2');
  await typeSlow(v(d.getByLabel(/^Not/)).first(), 'Sabah serinliğinde, damlama ile verin.');
  await shot(d, 'plan-dolu');
  await shot(d, 'plan-dolu-tam', { fullPage: true });
});
await beat('Kaydet → taslak', async () => {
  await v(d.getByRole('button', { name: /^Kaydet$/ })).click();
  await v(d.getByText('Bu plan henüz çiftçiye gönderilmedi.')).first().waitFor({ timeout: 15000 });
  await shot(d, 'taslak');
  await shot(d, 'taslak-tam', { fullPage: true });
});
await beat('Çiftçiye gönder', async () => {
  await v(d.getByRole('button', { name: 'Çiftçiye gönder' })).first().click();
  await v(d.getByText('Plan çiftçiye gönderildi.')).first().waitFor({ timeout: 15000 });
  await shot(d, 'gonderildi');
});
await beat('WhatsApp ile Paylaş', async () => {
  const [popup] = await Promise.all([
    dctx.waitForEvent('page', { timeout: 15000 }),
    v(d.getByRole('button', { name: 'WhatsApp ile Paylaş' })).first().click(),
  ]);
  const url = popup.url();
  const m = /[?&]text=([^&]*)/.exec(url);
  writeFileSync(`${OUT}/whatsapp-metni.txt`, m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : url);
  await popup.close();
  await pause(d, 1200);
  await shot(d, 'whatsapp-sonrasi');
});
await beat('Planlar listesi (gönderildikten sonra)', async () => {
  try {
    sabahSaati();
  } catch (e) {
    log.push(`HATA  Plan saatleri (2): ${String(e.message).split('\n')[0]}`);
  }
  await d.goto(`${APP}/dealer/plans`);
  await v(d.getByText('Hasan Demir')).first().waitFor({ timeout: 15000 });
  await pause(d, 1500);
  await shot(d, 'planlar-son');
});
await beat('Bağlantı kodu (Fatma Kaya)', async () => {
  await d.goto(`${APP}/dealer/farmers`);
  await v(d.getByText('Fatma Kaya')).first().click();
  await v(d.getByText('Bağlantı kodu oluştur')).first().click();
  await v(d.getByText(/30 dakika/)).first().waitFor({ timeout: 15000 });
  await pause(d, 1200);
  await shot(d, 'baglanti-kodu');
});

// ------------------------------------------------------------------ Çiftçi (Hasan Demir) telefonu
const fctx = await browser.newContext(ctxOpts);
const f = await fctx.newPage();
await beat('Çiftçi girişi → Planlarım', async () => {
  await signIn(f, 'farmer', 'hasan@demo.local');
  await v(f.getByText('Yukarı Sera')).first().waitFor({ timeout: 30000 });
  await pause(f, 1500);
  await shot(f, 'ciftci-planlarim');
});
await beat('Çiftçi planı açar', async () => {
  await v(f.getByRole('button', { name: 'Planı aç' })).first().click();
  await v(f.getByText('1. Sulama')).first().waitFor({ timeout: 15000 });
  await pause(f, 1200);
  await shot(f, 'ciftci-plan');
  await shot(f, 'ciftci-plan-tam', { fullPage: true });
});
await beat('Çiftçi arazileri', async () => {
  await f.goto(`${APP}/farmer/fields`);
  await v(f.getByText('Yukarı Sera')).first().waitFor({ timeout: 15000 });
  await pause(f, 1200);
  await shot(f, 'ciftci-arazilerim');
});

await dctx.close();
await fctx.close();
await browser.close();
writeFileSync(`${OUT}/rapor.txt`, log.join('\n') + '\n');
console.log(log.join('\n'));
