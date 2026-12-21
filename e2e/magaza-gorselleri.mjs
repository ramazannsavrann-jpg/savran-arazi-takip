// Mağaza ekran görüntüleri (1080×1920): yerel Supabase'e örnek (uydurma) bayi verisi koyar, gerçek ekranları çeker.
// Kullanım: temiz yerel Supabase + uygulamanın web sürümü (8081) açıkken: node e2e/magaza-gorselleri.mjs <klasör>
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { chromium } from 'playwright';

const OUT = process.argv[2] ?? 'docs/magaza/gorsel';
const APP = 'http://localhost:8081';
const PW = 'Ornek-Sifre-1!';
mkdirSync(OUT, { recursive: true });
const st = JSON.parse(
  execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString(),
);
if (!/127\.0\.0\.1|localhost/.test(st.API_URL)) throw new Error('yalnız yerel veritabanında çalışır');
const admin = createClient(st.API_URL, st.SECRET_KEY, { auth: { persistSession: false } });
const sql = (q) =>
  execSync('docker exec -i supabase_db_savran-arazi-takip psql -U postgres -qAt -v ON_ERROR_STOP=1', {
    input: q,
  })
    .toString()
    .trim();
const user = async (email, name) => {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PW,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) throw error;
  return data.user.id;
};
const owner = await user('sahip@ornek.test', 'Hasan Yıldız');
const emp = await user('calisan@ornek.test', 'Emre Kaya');
const farmer = await user('ciftci@ornek.test', 'Mehmet Demir');

const farmers = [
  ['Mehmet Demir', 'Mavikent', 'Domates Serası', 'Domates', 6.5],
  ['Ayşe Arslan', 'Beykonak', 'Büyük Sera', 'Biber', 4],
  ['Hüseyin Çetin', 'Hacıveliler', 'Yol Kenarı Serası', 'Hıyar', 3.5],
  ['Fatma Şahin', 'Yenice', '2. Sera', 'Patlıcan', 5],
  ['Osman Koç', 'Mavikent', 'Üst Sera', 'Domates', 8],
  ['Zeynep Aydın', 'Sarıcasu', 'Ev Önü Serası', 'Biber', 2.5],
];
const plans = [
  [
    0,
    emp,
    [
      [
        ['18-18-18', 2],
        ['Hümik asit', 1, 'L'],
      ],
      [['16-8-24', 2.5]],
      [
        ['16-8-24', 3],
        ['Potasyum nitrat', 1.5],
      ],
    ],
    'app',
  ],
  [1, emp, [[['18-18-18', 2]], [['16-8-24', 2]]], 'whatsapp'],
  [2, owner, [[['20-20-20', 1.5]], [['16-8-24', 2]]], 'whatsapp'],
  [4, owner, [[['18-18-18', 2.5]]], null],
];
let q = `insert into public.dealers (id, name, phone, city, district, status) values ('d0000000-0000-0000-0000-000000000001', 'Yeşil Vadi Tarım', '0242 000 00 00', 'Antalya', 'Kumluca', 'active');
insert into public.dealer_members (dealer_id, user_id, role) values ('d0000000-0000-0000-0000-000000000001','${owner}','owner'),('d0000000-0000-0000-0000-000000000001','${emp}','employee');\n`;
const D = "'d0000000-0000-0000-0000-000000000001'";
farmers.forEach(([n, v, f, c, a], i) => {
  q += `insert into public.farmers (id, dealer_id, full_name, phone, village, district) values ('fa000000-0000-0000-0000-00000000000${i}', ${D}, '${n}', '0500 000 00 0${i}', '${v}', 'Kumluca');
insert into public.fields (id, dealer_id, farmer_id, name, crop, area_decare) values ('f1000000-0000-0000-0000-00000000000${i}', ${D}, 'fa000000-0000-0000-0000-00000000000${i}', '${f}', '${c}', ${a});\n`;
});
q += `insert into public.farmer_links (farmer_id, dealer_id, user_id) values ('fa000000-0000-0000-0000-000000000000', ${D}, '${farmer}');\n`;
plans.forEach(([fi, by, stages, channel], i) => {
  const [p, v] = [`9a000000-0000-0000-0000-00000000000${i}`, `9b000000-0000-0000-0000-00000000000${i}`];
  q += `select set_config('request.jwt.claims', '{"sub":"${by}","role":"authenticated"}', false);
insert into public.fertilization_plans (id, dealer_id, farmer_id, field_id, crop) values ('${p}', ${D}, 'fa000000-0000-0000-0000-00000000000${fi}', 'f1000000-0000-0000-0000-00000000000${fi}', '${farmers[fi][3]}');
insert into public.plan_versions (id, dealer_id, plan_id) values ('${v}', ${D}, '${p}');\n`;
  stages.forEach((items, si) => {
    const s = `9c000000-0000-0000-000${i}-00000000000${si}`;
    q += `insert into public.plan_stages (id, dealer_id, version_id, stage_no) values ('${s}', ${D}, '${v}', ${si + 1});\n`;
    items.forEach(([n, dose, unit = 'kg'], k) => {
      q += `insert into public.plan_items (dealer_id, version_id, stage_id, position, product_name, dose_per_decare, unit) values (${D}, '${v}', '${s}', ${k + 1}, '${n}', ${dose}, '${unit}');\n`;
    });
  });
  if (channel)
    q += `insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values (${D}, '${p}', '${v}', '${channel}');\n`;
});
sql(q);

const browser = await chromium.launch();
const open = async (role, email) => {
  const p = await (
    await browser.newContext({
      viewport: { width: 405, height: 720 },
      deviceScaleFactor: 1080 / 405,
      locale: 'tr-TR',
    })
  ).newPage();
  await p.goto(APP);
  await p.getByText(role).filter({ visible: true }).first().click();
  await p.getByLabel('E-posta adresiniz').filter({ visible: true }).fill(email);
  await p.getByLabel('Şifreniz').filter({ visible: true }).fill(PW);
  await p.getByRole('button', { name: 'Giriş yap', exact: true }).filter({ visible: true }).click();
  await p.waitForTimeout(4000);
  return p;
};
const shot = async (p, path, wait, name) => {
  if (path) await p.goto(`${APP}${path}`);
  await p.getByText(wait).filter({ visible: true }).first().waitFor({ timeout: 20000 });
  await p.waitForTimeout(path ? 4500 : 500);
  await p.screenshot({ path: `${OUT}/${name}.png` });
};
const b = await open('Bayi/Zirai danışman girişi', 'sahip@ornek.test');
await shot(b, '/dealer/plans', 'Mehmet Demir', '1-planlar');
await shot(b, '/plans/9a000000-0000-0000-0000-000000000000', '1. Sulama', '2-plan');
await shot(b, '/dealer/farmers', 'Ayşe Arslan', '3-ciftciler');
await shot(b, '/reports', 'Gidilen çiftçi', '4-rapor');
const f = await open('Çiftçi girişi', 'ciftci@ornek.test');
await shot(f, '/farmer/plans', 'Domates Serası', '5-ciftci');
await browser.close();
