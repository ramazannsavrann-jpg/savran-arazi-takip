-- Sponsor yalnız seçilen ülkelerdeki bayide görünür (KARARLAR 108).
begin;
select * from no_plan();
\ir ../ortak.psql

insert into public.sponsors (name, is_active) values ('Türk Firma', true);
insert into public.sponsors (name, is_active, countries) values ('Alman Firma', true, '{DE,AT}');
insert into public.products (dealer_id, category, display_name, sponsor_id)
  select null, 'sponsor', name || ' Ürünü', id from public.sponsors;
select is((select countries from public.sponsors where name = 'Türk Firma'), '{TR}'::text[], 'Ülke seçilmezse Türkiye');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select results_eq($$select name from public.sponsors$$, $$values ('Türk Firma')$$, 'Türkiye bayisi yalnız Türkiye sponsorunu görür');
select results_eq($$select display_name from public.products where sponsor_id is not null$$, $$values ('Türk Firma Ürünü')$$,
  'Başka ülkenin sponsor ürünü görünmez');
reset role;

update public.dealers set country = 'AT' where id = 'da000000-0000-0000-0000-00000000000a';
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select results_eq($$select name from public.sponsors$$, $$values ('Alman Firma')$$, 'Avusturya bayisi kendi ülkesinin sponsorunu görür');
select results_eq($$select display_name from public.products where sponsor_id is not null$$, $$values ('Alman Firma Ürünü')$$,
  'Ürünü de görünür');
update public.sponsors set countries = '{AT,TR}';
reset role;
select is((select countries from public.sponsors where name = 'Alman Firma'), '{DE,AT}'::text[], 'Bayi ülkeleri değiştiremez');

select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.sponsors), 2, 'Yönetici hepsini görür');
update public.sponsors set countries = '{TR,DE}' where name = 'Türk Firma';
select is((select countries from public.sponsors where name = 'Türk Firma'), '{TR,DE}'::text[], 'Yönetici ülke ekler');
select throws_ok($$update public.sponsors set countries = '{}'$$, '23514', null, 'Ülkesiz sponsor olmaz');
select throws_ok($$update public.sponsors set countries = '{Almanya}'$$, '23514', null, 'Ülke iki harfli kod olmalı');
reset role;

select * from finish();
rollback;
