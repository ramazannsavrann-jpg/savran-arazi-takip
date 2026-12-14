-- Sponsorlu katalog (KARARLAR 71): yalnız yönetici sponsor ekler/açar; kapalı sponsor ve ürünleri bayiye görünmez.
begin;
select * from no_plan();
\ir ../ortak.psql

-- Bayi sponsor ekleyemez.
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select throws_ok($$insert into public.sponsors (name) values ('Sahte Firma')$$, '42501', null, 'Bayi sponsor ekleyemez');
reset role;

-- Yönetici sponsor ve ürününü ekler (kapalı).
select tests.as_user('ad000000-0000-0000-0000-000000000001');
insert into public.sponsors (name) values ('Örnek Tarım');
insert into public.products (dealer_id, category, display_name, sponsor_id)
  select null, 'sponsor', 'Örnek Jel', id from public.sponsors where name = 'Örnek Tarım';
select is((select count(*)::int from public.products where sponsor_id is not null), 1, 'Yönetici kapalı sponsorun ürününü görür');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.sponsors), 0, 'Kapalı sponsor bayiye görünmez');
select is((select count(*)::int from public.products where sponsor_id is not null), 0, 'Kapalı sponsorun ürünü bayiye görünmez');
update public.sponsors set is_active = true;
reset role;
select is((select is_active from public.sponsors where name = 'Örnek Tarım'), false,
  'Bayi sponsoru açamaz');

-- Yönetici açar → bayi görür.
select tests.as_user('ad000000-0000-0000-0000-000000000001');
update public.sponsors set is_active = true where name = 'Örnek Tarım';
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((select name from public.sponsors), 'Örnek Tarım', 'Açık sponsor bayiye görünür');
select is((select display_name from public.products where sponsor_id is not null), 'Örnek Jel', 'Açık sponsorun ürünü görünür');
reset role;

-- Kurallar: sponsor ürünü 'sponsor' kategorisinde ve merkezi; normal ürün 'sponsor' olamaz.
select throws_ok($$insert into public.products (dealer_id, category, display_name) values (null, 'sponsor', 'Kategorisiz')$$,
  '23514', null, 'Sponsorsuz ürün "sponsor" kategorisinde olamaz');
select throws_ok($$insert into public.products (dealer_id, category, display_name, sponsor_id) select null, 'npk', 'Yanlış', id from public.sponsors limit 1$$,
  '23514', null, 'Sponsor ürünü başka kategoride olamaz');

select * from finish();
rollback;
