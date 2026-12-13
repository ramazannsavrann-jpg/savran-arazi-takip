-- Sık kullanılanlar: son 30 günde en çok yazılan gübreler; plan başına 1; iptal ve eski sürüm sayılmaz;
-- başka bayi göremez.
begin;
select * from no_plan();
\ir ../ortak.psql

-- A bayisinde iki planda 20-20-20 var (biri gönderilmiş, biri taslak); şeker gübreyi bir plana ekle.
insert into public.plan_items (id, dealer_id, version_id, stage_id, product_id, dose_per_decare, unit) values
  ('6a000000-0000-0000-0000-0000000000e1', 'da000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-0000000000d0',
   '5a000000-0000-0000-0000-0000000000d0', '9c000000-0000-0000-0000-000000000002', 1, 'kg');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select results_eq(
  $$select display_name, use_count from public.dealer_frequent_products('da000000-0000-0000-0000-00000000000a')$$,
  $$values ('20-20-20'::text, 2), ('Şeker gübre (Amonyum sülfat)'::text, 1)$$,
  'Çalışan kendi bayisinin sık kullanılanlarını görür, en çok yazılan önce');
reset role;

-- Taslak planı iptal et: o plandaki gübreler sayılmaz.
update public.fertilization_plans set status = 'cancelled', cancelled_at = now()
  where id = '7a000000-0000-0000-0000-0000000000d0';
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select results_eq(
  $$select display_name, use_count from public.dealer_frequent_products('da000000-0000-0000-0000-00000000000a')$$,
  $$values ('20-20-20'::text, 1)$$,
  'İptal edilen plan sayılmaz');
reset role;

-- 30 günden eski sürüm sayılmaz (dönemsel).
-- (gönderilmiş sürüm kilitli; tarihi yalnız test için tetikleyicisiz değiştirilir)
set local session_replication_role = replica;
update public.plan_versions set created_at = now() - interval '31 days'
  where id = '8a000000-0000-0000-0000-00000000000a';
set local session_replication_role = origin;
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.dealer_frequent_products('da000000-0000-0000-0000-00000000000a')), 0,
  'Son 30 günde yazılmayan gübre listede yok');
select is((select count(*)::int from public.dealer_frequent_products('da000000-0000-0000-0000-00000000000a', 60)), 1,
  'Gün sayısı verilirse daha eskiye bakılır');
reset role;

-- Başka bayinin sahibi A'nın listesini göremez; kendi listesini görür.
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.dealer_frequent_products('da000000-0000-0000-0000-00000000000a', 60)), 0,
  'Başka bayi göremez (RLS)');
select is((select count(*)::int from public.dealer_frequent_products('db000000-0000-0000-0000-00000000000b')), 1,
  'B bayisi kendi sık kullanılanını görür');
reset role;

-- Giriş yapmamış kullanıcı çağıramaz.
select tests.as_anon();
select throws_ok($$select * from public.dealer_frequent_products('da000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'Anonim çağıramaz');
reset role;

select * from finish();
rollback;
