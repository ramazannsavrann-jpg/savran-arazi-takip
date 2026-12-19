// Kullanım videosu için örnek (uydurma) veri. YALNIZ yerel Supabase'e yazar.
// Gübreler: 16-8-24, 20-10-20 (+ Humik asit, Potasyum nitrat). Sponsor verisi eklenmez.
import { execSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

export const PW = 'Ornek-Sifre-1!';
const st = JSON.parse(
  execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString(),
);
if (!/127\.0\.0\.1|localhost/.test(st.API_URL)) throw new Error('yalnız yerel veritabanında çalışır');
const admin = createClient(st.API_URL, st.SECRET_KEY, { auth: { persistSession: false } });
export const sql = (q) =>
  execSync('docker exec -i supabase_db_savran-arazi-takip psql -U postgres -qAt -v ON_ERROR_STOP=1', {
    input: q,
  })
    .toString()
    .trim();
export const user = async (email, name) => {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PW,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) throw error;
  return data.user.id;
};

export async function seed() {
  const owner = await user('sahip@ornek.test', 'Hasan Yıldız');
  const emp = await user('calisan@ornek.test', 'Emre Kaya');
  await user('ciftci@ornek.test', 'Mehmet Demir'); // bağlı değil: 07. sahnede kodla bağlanır
  await user('yeni-calisan@ornek.test', 'Elif Aksoy'); // 02. sahnede çalışan olarak davet edilir
  const D = "'d0000000-0000-0000-0000-000000000001'";
  // [ad, köy, arazi, ürün, dekar, enlem, boylam, kaç gün önce ziyaret (null: hiç)]
  const farmers = [
    ['Mehmet Demir', 'Mavikent', 'Domates Serası', 'Domates', 6.5, 36.3301, 30.4502, 2],
    ['Ayşe Arslan', 'Beykonak', 'Büyük Sera', 'Biber', 4, 36.3405, 30.3561, 9],
    ['Hüseyin Çetin', 'Hacıveliler', 'Yol Kenarı Serası', 'Hıyar', 3.5, 36.3842, 30.3127, 21],
    ['Fatma Şahin', 'Yenice', '2. Sera', 'Patlıcan', 5, 36.3529, 30.2731, null],
    ['Osman Koç', 'Mavikent', 'Üst Sera', 'Domates', 8, 36.3248, 30.4407, 4],
    ['Zeynep Aydın', 'Sarıcasu', 'Ev Önü Serası', 'Biber', 2.5, 36.3701, 30.2402, 16],
  ];
  let q = `insert into public.dealers (id, name, phone, city, district, status) values (${D}, 'Yeşil Vadi Tarım', '0242 000 00 00', 'Antalya', 'Kumluca', 'active');
insert into public.dealer_members (dealer_id, user_id, role) values (${D},'${owner}','owner'),(${D},'${emp}','employee');\n`;
  farmers.forEach(([n, v, f, c, a, lat, lng, ago], i) => {
    const fid = `f1000000-0000-0000-0000-00000000000${i}`;
    q += `insert into public.farmers (id, dealer_id, full_name, phone, village, district) values ('fa000000-0000-0000-0000-00000000000${i}', ${D}, '${n}', '0500 000 00 0${i}', '${v}', 'Kumluca');
insert into public.fields (id, dealer_id, farmer_id, name, crop, area_decare, latitude, longitude, location_set_at) values ('${fid}', ${D}, 'fa000000-0000-0000-0000-00000000000${i}', '${f}', '${c}', ${a}, ${lat}, ${lng}, now() - interval '60 days');\n`;
    if (ago !== null)
      for (const extra of [ago, ago + 14, ago + 31])
        q += `insert into public.visits (dealer_id, field_id, visited_at, visited_by) values (${D}, '${fid}', now() - interval '${extra} days', '${emp}');\n`;
  });
  // Geçmiş sezon (Domates Serası, geçen yıl Biber)
  q += `insert into public.seasons (dealer_id, field_id, name, crop, started_on, ended_on, created_by) values (${D}, 'f1000000-0000-0000-0000-000000000000', '2025 Güz', 'Biber', '2025-08-20', '2026-02-10', '${owner}'), (${D}, 'f1000000-0000-0000-0000-000000000000', '2025 İlkbahar', 'Hıyar', '2025-02-25', '2025-06-30', '${owner}');\n`;
  // Planlar: [çiftçi, yazan, sulamalar, kaç gün önce, gönderim, not]
  const plans = [
    [
      0,
      emp,
      [
        [
          ['16-8-24', 2.5],
          ['Humik asit', 1, 'L'],
        ],
        [['20-10-20', 3]],
      ],
      0,
      'app',
      'Sabah erken veriniz.',
    ],
    [1, emp, [[['20-10-20', 2]], [['16-8-24', 2.5]]], 2, 'whatsapp', null],
    [
      2,
      owner,
      [
        [['16-8-24', 2]],
        [
          ['20-10-20', 2],
          ['Potasyum nitrat', 1],
        ],
      ],
      25,
      'whatsapp',
      null,
    ],
    [4, owner, [[['20-10-20', 2.5]]], 5, 'app', null],
    [0, owner, [[['20-10-20', 2]], [['16-8-24', 2]]], 20, 'app', null],
    [0, emp, [[['16-8-24', 1.5]]], 48, 'app', 'İlk sulama.'],
    [5, emp, [[['20-10-20', 1.5]]], 7, null, null],
  ];
  plans.forEach(([fi, by, stages, ago, channel, note], i) => {
    const [p, v] = [`9a000000-0000-0000-0000-00000000000${i}`, `9b000000-0000-0000-0000-00000000000${i}`];
    const at = `now() - interval '${ago} days'`;
    q += `select set_config('request.jwt.claims', '{"sub":"${by}","role":"authenticated"}', false);
insert into public.fertilization_plans (id, dealer_id, farmer_id, field_id, crop, created_at) values ('${p}', ${D}, 'fa000000-0000-0000-0000-00000000000${fi}', 'f1000000-0000-0000-0000-00000000000${fi}', '${farmers[fi][3]}', ${at});
insert into public.plan_versions (id, dealer_id, plan_id, note, created_at, created_by) values ('${v}', ${D}, '${p}', ${note ? `'${note}'` : 'null'}, ${at}, '${by}');\n`;
    stages.forEach((items, si) => {
      const s = `9c000000-0000-0000-000${i}-00000000000${si}`;
      q += `insert into public.plan_stages (id, dealer_id, version_id, stage_no) values ('${s}', ${D}, '${v}', ${si + 1});\n`;
      items.forEach(([n, dose, unit = 'kg'], k) => {
        q += `insert into public.plan_items (dealer_id, version_id, stage_id, position, product_id, product_name, dose_per_decare, unit) values (${D}, '${v}', '${s}', ${k + 1}, (select id from public.products where dealer_id is null and display_name = '${n}'), '${n}', ${dose}, '${unit}');\n`;
      });
    });
    if (channel)
      q += `insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values (${D}, '${p}', '${v}', '${channel}');\n`;
  });
  // Bayi başvurusu otomatik onaylansın (canlıdaki gibi; "Başvurunuz inceleniyor" ekranı görünmez).
  q += `update public.app_settings set auto_approve_dealers = true where id;\n`;
  // Gönderim saatleri planın yazıldığı güne çekilir (yoksa hepsi "bugün gönderildi" görünür).
  q += `set session_replication_role = replica;
update public.plan_versions set sent_at = created_at where sent_at is not null;
update public.plan_versions set locked_at = created_at where locked_at is not null;
update public.plan_versions set whatsapp_shared_at = created_at where whatsapp_shared_at is not null;
update public.plan_shares s set shared_at = v.created_at from public.plan_versions v where v.id = s.version_id;
update public.notifications set created_at = now() - interval '1 day';
set session_replication_role = origin;\n`;
  sql(q);
  return { owner, emp };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(await seed());
}
