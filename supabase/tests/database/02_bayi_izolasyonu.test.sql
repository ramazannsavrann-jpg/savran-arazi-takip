-- Tenant izolasyonu: bir bayi başka bayinin hiçbir kaydını göremez, değiştiremez, ekleyemez.
begin;
\ir ../ortak.psql
select * from no_plan();

-- A sahibi kendi bayisinin her tablosunu görür (testin anlamlı olduğunun kanıtı).
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select cmp_ok(tests.visible(t, $$dealer_id = 'da000000-0000-0000-0000-00000000000a'$$), '>', 0,
  'A sahibi kendi bayisinin satırlarını görür: ' || t)
from tests.dealer_tables() t;
reset role;

-- A çalışanı da (Planlar ekranı: sahip ve TÜM çalışanlar) aynı kayıtları görür.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.visible('fertilization_plans'), 2, 'A çalışanı bayinin tüm planlarını görür');
select is(tests.visible('dealers'), 1, 'A çalışanı yalnızca kendi bayisini görür');
reset role;

-- B sahibi A'nın hiçbir satırını göremez.
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is(tests.visible(t, $$dealer_id = 'da000000-0000-0000-0000-00000000000a'$$), 0,
  'B sahibi A bayisinin satırlarını göremez: ' || t)
from tests.dealer_tables() t;
select is(tests.visible('dealers', $$id = 'da000000-0000-0000-0000-00000000000a'$$), 0,
  'B sahibi A bayisini göremez');
select is(tests.visible('profiles', $$id = 'a0000000-0000-0000-0000-000000000001'$$), 0,
  'B sahibi A sahibinin profilini göremez');
select is(tests.visible('products', 'dealer_id is null'), 2, 'B sahibi merkezi kataloğu görür');

-- B, A'nın satırlarını güncelleyemez / silemez (RLS 0 satır bırakır).
select is(tests.affected(format(
  $$update public.%I set %s where dealer_id = 'da000000-0000-0000-0000-00000000000a'$$, tbl, setter)), 0,
  'B, A bayisinin satırını güncelleyemez: ' || tbl)
from (values
  ('farmers', $$full_name = 'Ele geçirildi'$$),
  ('fields', $$name = 'Ele geçirildi'$$),
  ('seasons', $$name = 'Ele geçirildi'$$),
  ('visits', $$note = 'Ele geçirildi'$$),
  ('products', $$display_name = 'Ele geçirildi'$$),
  ('fertilization_plans', $$status = 'cancelled'$$),
  ('plan_versions', $$note = 'Ele geçirildi'$$),
  ('plan_stages', $$stage_no = 9$$),
  ('plan_items', $$dose_per_decare = 99$$)
) as x(tbl, setter);

select is(tests.affected(format(
  $$delete from public.%I where dealer_id = 'da000000-0000-0000-0000-00000000000a'$$, tbl)), 0,
  'B, A bayisinin satırını silemez: ' || tbl)
from unnest(array['plan_items', 'plan_stages', 'plan_versions']) tbl;

select is(tests.affected($$update public.dealers set name = 'Ele geçirildi' where id = 'da000000-0000-0000-0000-00000000000a'$$),
  0, 'B, A bayisinin bilgisini değiştiremez');

-- B, A adına kayıt ekleyemez.
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Sahte', '05550000009')$$,
  '42501', null, 'B, A bayisine çiftçi ekleyemez');
select throws_ok(
  $$insert into public.fields (dealer_id, farmer_id, name) values ('da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', 'Sahte')$$,
  '42501', null, 'B, A bayisine arazi ekleyemez');
select throws_ok(
  $$insert into public.visits (dealer_id, field_id) values ('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'B, A bayisine ziyaret ekleyemez');
select throws_ok(
  $$insert into public.products (dealer_id, category, display_name) values ('da000000-0000-0000-0000-00000000000a', 'other', 'Sahte')$$,
  '42501', null, 'B, A bayisine ürün ekleyemez');
select throws_ok(
  $$insert into public.products (dealer_id, category, display_name) values (null, 'other', 'Sahte merkezi')$$,
  '42501', null, 'Bayi merkezi kataloğa ürün ekleyemez');
select throws_ok(
  $$insert into public.fertilization_plans (dealer_id, farmer_id, field_id) values ('da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'B, A bayisine plan ekleyemez');
select throws_ok(
  $$insert into public.plan_versions (dealer_id, plan_id) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'B, A planına sürüm ekleyemez');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-00000000000a', 'whatsapp')$$,
  '42501', null, 'B, A planını paylaşmış gibi kayıt ekleyemez');

-- B kendi dealer_id'si ile A'nın kayıtlarına bağlanamaz (bileşik yabancı anahtar).
select throws_ok(
  $$insert into public.fields (dealer_id, farmer_id, name) values ('db000000-0000-0000-0000-00000000000b', 'fa000000-0000-0000-0000-00000000000a', 'Sahte')$$,
  '23503', null, 'B, A''nın çiftçisine kendi bayisi adına arazi bağlayamaz');
select throws_ok(
  $$insert into public.fertilization_plans (dealer_id, farmer_id, field_id) values ('db000000-0000-0000-0000-00000000000b', 'fb000000-0000-0000-0000-00000000000b', '1a000000-0000-0000-0000-00000000000a')$$,
  '23503', null, 'B, A''nın arazisine plan yazamaz');
select throws_ok(
  $$insert into public.plan_stages (dealer_id, version_id, stage_no) values ('db000000-0000-0000-0000-00000000000b', '8a000000-0000-0000-0000-0000000000d0', 2)$$,
  '23503', null, 'B, A''nın taslak sürümüne aşama ekleyemez');
reset role;

-- Plan kalemine başka bayinin özel ürünü konamaz.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select throws_ok(
  $$insert into public.plan_items (dealer_id, version_id, stage_id, product_id, dose_per_decare, unit) values ('da000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-0000000000d0', '5a000000-0000-0000-0000-0000000000d0', '9b000000-0000-0000-0000-00000000000b', 1, 'L')$$,
  '23503', null, 'A, B bayisinin özel ürününü plana ekleyemez');
select throws_ok(
  $$update public.farmers set dealer_id = 'db000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'Çiftçi kaydının bayisi istemciden değiştirilemez');
select throws_ok(
  $$insert into public.farmer_links (farmer_id, dealer_id, user_id) values ('fa000000-0000-0000-0000-00000000000a', 'da000000-0000-0000-0000-00000000000a', 'f0000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'Çiftçi bağlantısı istemciden doğrudan yazılamaz (yalnız bağlantı koduyla)');
select throws_ok(
  $$select code_hash from public.link_codes$$,
  '42501', null, 'Bağlantı kodunun özeti (hash) istemciye gösterilmez');
select throws_ok(
  $$insert into public.notifications (user_id, kind, title, body, idempotency_key) values ('f0000000-0000-0000-0000-000000000001', 'plan_sent', 'x', 'y', 'z')$$,
  '42501', null, 'Bildirim kaydını istemci yazamaz (yalnız sunucu)');
reset role;

-- Çalışan ↔ sahip yetkileri.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.affected($$update public.dealers set name = 'Çalışan değiştirdi'$$), 0,
  'Çalışan bayi bilgilerini değiştiremez');
select is(tests.visible('dealer_members'), 3, 'Çalışan bayi üyelerini görür');
select throws_ok(
  $$insert into public.dealer_members (dealer_id, user_id, role) values ('da000000-0000-0000-0000-00000000000a', 'f0000000-0000-0000-0000-000000000002', 'owner')$$,
  '42501', null, 'Çalışan kendine/başkasına yetki veremez');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(tests.affected($$update public.dealers set name = 'A Tarım Ltd.'$$), 1,
  'Sahip bayi bilgilerini değiştirebilir');
select throws_ok($$update public.dealers set status = 'suspended'$$, '42501', null,
  'Sahip bayi durumunu (onay/askı) değiştiremez');
reset role;

-- Çıkarılmış çalışan hiçbir şey göremez.
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select is(tests.visible(t, $$dealer_id = 'da000000-0000-0000-0000-00000000000a'$$), 0,
  'Çıkarılan çalışan A bayisini artık göremez: ' || t)
from tests.dealer_tables() t;
select is(tests.visible('dealers'), 0, 'Çıkarılan çalışan bayiyi göremez');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Sahte', '05550000009')$$,
  '42501', null, 'Çıkarılan çalışan kayıt ekleyemez');
reset role;

-- Yönetici: bayi onayı kayıt altına alınır. Bütün çiftçileri, bağlantıları ve arazileri YALNIZ OKUR
-- (KARARLAR 43); planları ve ziyaretleri göremez; çiftçi ekleyemez/değiştiremez.
create temp table admin_counts on commit drop as
  select (select count(*) from public.farmers)::int as farmers,
         (select count(*) from public.fields)::int as fields,
         (select count(*) from public.farmer_links)::int as links;
grant select on admin_counts to authenticated;
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(tests.visible('dealers'), 2, 'Yönetici tüm bayileri görür');
select is(tests.visible('farmers'), (select farmers from admin_counts), 'Yönetici bütün çiftçileri görür');
select is(tests.visible('fields'), (select fields from admin_counts), 'Yönetici bütün arazileri görür');
select is(tests.visible('farmer_links'), (select links from admin_counts), 'Yönetici çiftçi bağlantılarını görür');
select cmp_ok((select farmers from admin_counts), '>', 0, 'Test verisinde çiftçi var (test anlamlı)');
select is(tests.visible('fertilization_plans'), 0, 'Yönetici bayilerin planlarını doğrudan göremez');
select is(tests.visible('visits'), 0, 'Yönetici ziyaretleri göremez');
select is(tests.affected($$update public.farmers set full_name = 'Değişti' where true$$), 0,
  'Yönetici çiftçi bilgisini değiştiremez');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Sahte', '05550000008')$$,
  '42501', null, 'Yönetici çiftçi ekleyemez');
select is(tests.affected($$update public.dealers set status = 'suspended' where id = 'db000000-0000-0000-0000-00000000000b'$$), 1,
  'Yönetici bayi durumunu değiştirebilir');
select is(tests.visible('admin_audit_log', $$target_table = 'dealers' and action = 'update'$$), 1,
  'Yönetici işlemi erişim kaydına yazıldı');
select lives_ok(
  $$insert into public.products (dealer_id, category, display_name) values (null, 'micro', 'Bor')$$,
  'Yönetici merkezi kataloğa ürün ekler');
select is(tests.visible('admin_audit_log', $$target_table = 'products'$$), 1,
  'Katalog değişikliği erişim kaydına yazıldı');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(tests.visible('admin_audit_log'), 0, 'Bayi erişim kayıtlarını göremez');
reset role;

-- Giriş yapmamış kullanıcı hiçbir tabloya erişemez.
select tests.as_anon();
select throws_ok(format('select count(*) from public.%I', t), '42501', null,
  'Giriş yapmamış kullanıcı okuyamaz: ' || t)
from tests.dealer_tables() t;
reset role;

select * from finish();
rollback;
