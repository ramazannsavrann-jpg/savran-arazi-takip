-- Kişiye özel sık kullanılanlar (KARARLAR 70): kişinin kendi yazdığı planlar, kendi gün/adet ayarı;
-- yeni başlayanda boş; başka bayi göremez; ayar yalnız 7/15/30/60 ve 3/5.
begin;
select * from no_plan();
\ir ../ortak.psql

-- A bayisinin iki planını da sahip (…001) yazmış olsun; çalışan (…002) hiç plan yazmamış.
set local session_replication_role = replica;
update public.plan_versions set created_by = 'a0000000-0000-0000-0000-000000000001'
  where dealer_id = 'da000000-0000-0000-0000-00000000000a';
set local session_replication_role = origin;

select tests.as_user('a0000000-0000-0000-0000-000000000001');
select results_eq(
  $$select display_name, use_count from public.my_frequent_products('da000000-0000-0000-0000-00000000000a')$$,
  $$values ('20-20-20'::text, 2)$$,
  'Sahip kendi yazdığı planlardaki gübreyi görür');
select is((select frequent_days from public.profiles where id = auth.uid()), 30::smallint, 'Varsayılan 30 gün');
select is((select frequent_limit from public.profiles where id = auth.uid()), 3::smallint, 'Varsayılan 3 gübre');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.my_frequent_products('da000000-0000-0000-0000-00000000000a')), 0,
  'Hiç plan yazmamış çalışanın listesi boş (yeni başlayan)');
-- Kendi ayarını değiştirir; geçersiz değer reddedilir.
update public.profiles set frequent_days = 60, frequent_limit = 5 where id = auth.uid();
select is((select frequent_days from public.profiles where id = auth.uid()), 60::smallint, 'Çalışan kendi gün ayarını değiştirir');
select throws_ok($$update public.profiles set frequent_days = 45 where id = auth.uid()$$, '23514', null,
  'Yalnız 7/15/30/60 gün');
select throws_ok($$update public.profiles set frequent_limit = 10 where id = auth.uid()$$, '23514', null,
  'Yalnız 3/5 gübre');
-- Başkasının ayarını değiştiremez.
update public.profiles set frequent_days = 7 where id = 'a0000000-0000-0000-0000-000000000001';
reset role;
select is((select frequent_days from public.profiles where id = 'a0000000-0000-0000-0000-000000000001'), 30::smallint,
  'Başkasının ayarı değişmez');

-- Gün ayarı uygulanır: sahibin sürümleri 20 gün önce; 15 gün ayarında görünmez.
set local session_replication_role = replica;
update public.plan_versions set created_at = now() - interval '20 days'
  where dealer_id = 'da000000-0000-0000-0000-00000000000a';
update public.profiles set frequent_days = 15 where id = 'a0000000-0000-0000-0000-000000000001';
set local session_replication_role = origin;
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.my_frequent_products('da000000-0000-0000-0000-00000000000a')), 0,
  '15 gün ayarında 20 gün önceki plan sayılmaz');
reset role;

-- Başka bayinin sahibi A bayisi için liste alamaz.
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.my_frequent_products('da000000-0000-0000-0000-00000000000a')), 0,
  'Başka bayi göremez');
reset role;

select tests.as_anon();
select throws_ok($$select * from public.my_frequent_products('da000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'Anonim çağıramaz');
reset role;

select * from finish();
rollback;
