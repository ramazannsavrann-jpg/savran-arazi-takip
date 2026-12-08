-- Faz 9: ziyaret kaydı ve Ziyaret ekranı özeti (list_field_visits).
begin;
\ir ../ortak.psql
select * from no_plan();

-- Ortak veride A'nın 1 arazisi (1 ziyaret, veriyi yükleyen kişi = yok), B'nin 1 arazisi var.
-- A'ya iki arazi daha: biri hiç ziyaret edilmemiş, biri 45 gün önce.
insert into public.fields (id, dealer_id, farmer_id, name, area_decare, crop) values
  ('1a000000-0000-0000-0000-0000000000a2', 'da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', 'Biber Tarlası', 3, 'Biber'),
  ('1a000000-0000-0000-0000-0000000000a3', 'da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', 'Hıyar Serası', 2, 'Hıyar');
-- Ortak verideki örnek planların otomatik yazdığı ziyaretler bu dosyada ölçümü bozmasın.
delete from public.visits where note is null;
update public.visits set visited_at = now() - interval '1 day' where note = 'A ziyaret';
insert into public.visits (dealer_id, field_id, visited_at, note) values
  ('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-0000000000a3', now() - interval '45 days', 'Eski ziyaret');

-- ---------------------------------------------------------------------------
-- Çalışan ziyaret kaydeder; ziyareti yapan sunucuda yazılır
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into public.visits (dealer_id, field_id, note)
    values ('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', '  Yapraklarda sararma  ')$$,
  'Çalışan ziyaret kaydeder');
select is(
  (select visited_by from public.visits where note like '%sararma%'),
  'a0000000-0000-0000-0000-000000000002'::uuid, 'Ziyareti yapan oturumdan yazıldı');
select throws_ok(
  $$insert into public.visits (dealer_id, field_id, visited_by)
    values ('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'Ziyareti yapan kişi istemciden yazılamaz');
select throws_ok(
  $$delete from public.visits where field_id = '1a000000-0000-0000-0000-00000000000a'$$,
  '42501', null, 'Ziyaret silinemez');
select throws_ok(
  $$insert into public.visits (dealer_id, field_id) values ('da000000-0000-0000-0000-00000000000a', '1b000000-0000-0000-0000-00000000000b')$$,
  '23503', null, 'Başka bayinin arazisine ziyaret yazılamaz');

-- ---------------------------------------------------------------------------
-- Ziyaret ekranı özeti
-- ---------------------------------------------------------------------------
select results_eq(
  $$select field_name, visit_count, last_visit_at is null
    from public.list_field_visits('da000000-0000-0000-0000-00000000000a')$$,
  $$values ('Biber Tarlası', 0, true), ('Hıyar Serası', 1, false), ('Domates Serası', 2, false)$$,
  'Hiç gidilmeyen önce, sonra en uzun süredir gidilmeyen; ziyaret sayısı doğru');
select is(
  (select last_visitor_name from public.list_field_visits('da000000-0000-0000-0000-00000000000a')
   where field_name = 'Domates Serası'),
  'Ayşe Çalışan', 'Son ziyareti yapan çalışanın adı');
select is(
  (select last_note from public.list_field_visits('da000000-0000-0000-0000-00000000000a')
   where field_name = 'Domates Serası'),
  '  Yapraklarda sararma  ', 'Son ziyaretin notu');
select results_eq(
  $$select field_name from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'never')$$,
  $$values ('Biber Tarlası')$$, 'Filtre: hiç ziyaret edilmeyenler');
select results_eq(
  $$select field_name from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'stale')$$,
  $$values ('Biber Tarlası'), ('Hıyar Serası')$$, 'Filtre: 30 günden eski (hiç gidilmeyenler dahil)');
select results_eq(
  $$select field_name from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'stale', null, null, 60)$$,
  $$values ('Biber Tarlası')$$, 'Gün sınırı değiştirilebilir (60 gün)');
select is(
  (select count(*)::int from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'all', 'sukru')),
  3, 'Çiftçi adıyla arama (Türkçe harfsiz)');
select results_eq(
  $$select field_name from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'all', 'hiyar')$$,
  $$values ('Hıyar Serası')$$, 'Arazi adıyla arama (Türkçe harfsiz)');
select is(
  (select count(*)::int from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'all', '%')),
  0, '% karakteri joker sayılmaz');
select is(
  (select count(*)::int from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'all', null, 'fa000000-0000-0000-0000-00000000000a')),
  3, 'Çiftçi detayı: yalnız o çiftçinin arazileri');
select is(
  (select count(*)::int from public.list_field_visits('db000000-0000-0000-0000-00000000000b')),
  0, 'A çalışanı B bayisinin arazilerini göremez');
-- ---------------------------------------------------------------------------
-- Yeni plan yazılınca ziyaret yapılmış sayılır (yeni sürüm sayılmaz)
-- ---------------------------------------------------------------------------
create temp table pr on commit drop as
select public.save_plan_draft(
  'da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-0000000000a2', null, null, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb
) as j;
grant select on pr to authenticated;
select results_eq(
  $$select visit_count, last_visitor_name from public.list_field_visits('da000000-0000-0000-0000-00000000000a')
    where field_name = 'Biber Tarlası'$$,
  $$values (1, 'Ayşe Çalışan'::text)$$,
  'Plan yazılınca araziye ziyaret yazıldı (ziyaret eden = planı yazan)');
select is(
  (select count(*)::int from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'never')),
  0, 'Arazi artık "hiç gidilmeyen" listesinde değil');
select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (select (j ->> 'plan_id')::uuid from pr), 1, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":3,"unit":"kg"}]}]'::jsonb);
select is(
  (select visit_count from public.list_field_visits('da000000-0000-0000-0000-00000000000a') where field_name = 'Biber Tarlası'),
  1, 'Taslağı yerinde düzeltmek yeni ziyaret saymaz');
insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'app' from pr;
select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (select (j ->> 'plan_id')::uuid from pr), 1, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":4,"unit":"kg"}]}]'::jsonb);
select is(
  (select visit_count from public.list_field_visits('da000000-0000-0000-0000-00000000000a') where field_name = 'Biber Tarlası'),
  1, 'Gönderilen planın yeni sürümü yeni ziyaret saymaz (yalnız yeni plan sayılır)');
reset role;

-- B bayisi A'nın ziyaretlerini göremez
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.list_field_visits('da000000-0000-0000-0000-00000000000a')), 0,
  'B bayisi A''nın ziyaret özetini göremez');
select is((select count(*)::int from public.visits where dealer_id = 'da000000-0000-0000-0000-00000000000a'), 0,
  'B bayisi A''nın ziyaretlerini göremez');
select results_eq(
  $$select field_name, visit_count from public.list_field_visits('db000000-0000-0000-0000-00000000000b')$$,
  $$values ('Biber Serası', 1)$$, 'B kendi arazisini görür');
reset role;

-- Çıkarılmış çalışan ziyaret yazamaz; çiftçi ziyaret göremez
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select throws_ok(
  $$insert into public.visits (dealer_id, field_id) values ('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'Çıkarılmış çalışan ziyaret yazamaz');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.visits), 0, 'Çiftçi ziyaret kayıtlarını görmez');
select is((select count(*)::int from public.list_field_visits('da000000-0000-0000-0000-00000000000a')), 0,
  'Çiftçi ziyaret özetini görmez');
select throws_ok(
  $$insert into public.visits (dealer_id, field_id) values ('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'Çiftçi ziyaret yazamaz');
reset role;

set local role anon;
select throws_ok($$select * from public.list_field_visits('da000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'Giriş yapmamış kullanıcı çağıramaz');
reset role;

select * from finish();
rollback;
