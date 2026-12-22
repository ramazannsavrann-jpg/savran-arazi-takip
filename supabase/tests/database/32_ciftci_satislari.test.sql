-- Çiftçi satış takibi "Satışlarım" (ISTEKLER 32, KARARLAR 91): yalnız sahibi görür; bayi ve yönetici göremez.
begin;
\ir ../ortak.psql
select * from no_plan();

create or replace function tests.try(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql; return 'ok';
exception when others then return sqlstate;
end;
$$;
grant execute on all functions in schema tests to authenticated, anon;

-- f1 sezon açar ve satış yazar; sahip sunucuda oturumdan yazılır (başkası adına yazamaz).
select tests.as_user('f0000000-0000-0000-0000-000000000001');
insert into public.sale_seasons (id, name, ends_on, currency) values
  ('5e000000-0000-0000-0000-000000000001', 'Biricik domatesim', '2027-06-30', 'TRY');
select is((select owner_id from public.sale_seasons where id = '5e000000-0000-0000-0000-000000000001'),
  'f0000000-0000-0000-0000-000000000001'::uuid, 'Sezonun sahibi oturumdaki kişi');
insert into public.sales (id, season_id, sold_on, quantity, unit, unit_price, channel, commission_pct) values
  ('5a1e0000-0000-0000-0000-000000000001', '5e000000-0000-0000-0000-000000000001', '2026-12-20', 1000, 'kg', 12.5, 'broker', 8);
select is(tests.visible('sales'), 1, 'Sahibi kendi satışını görür');
select is(tests.try($$insert into public.sale_seasons (owner_id, name, ends_on) values
  ('f0000000-0000-0000-0000-000000000002', 'Başkası', '2027-01-01')$$), '42501',
  'owner_id istemciden yazılamaz');
select is(tests.try($$insert into public.sales (season_id, sold_on, quantity, unit, unit_price, channel, commission_pct)
  values ('5e000000-0000-0000-0000-000000000001', '2026-12-20', 10, 'kg', 5, 'direct', 5)$$), '23514',
  'Direkt satışta komisyon olamaz');
select is(tests.try($$insert into public.sales (season_id, sold_on, quantity, unit, unit_price, channel)
  values ('5e000000-0000-0000-0000-000000000001', '2026-12-20', 10, 'ton', 5, 'direct')$$), '23514',
  'Birim yalnız kg / lb / kasa / adet');
select is(tests.try($$insert into public.sales (season_id, sold_on, quantity, unit, unit_price, channel)
  values ('5e000000-0000-0000-0000-000000000001', '2026-12-20', 10, 'lb', 5, 'direct')$$), 'ok', 'Libre kabul edilir');
delete from public.sales where unit = 'lb';
select is(tests.try($$insert into public.sales (season_id, sold_on, quantity, unit, unit_price, channel)
  values ('5e000000-0000-0000-0000-000000000001', '2026-12-20', 0, 'kg', 5, 'direct')$$), '23514',
  'Miktar sıfır olamaz');
select is(tests.affected($$update public.sale_seasons set ends_on = '2027-07-31'
  where id = '5e000000-0000-0000-0000-000000000001'$$), 1, 'Bitiş tarihini uzatabilir');
reset role;

-- f2 (başka çiftçi): göremez, değiştiremez, silemez, kendi satışını f1'in sezonuna koyamaz.
select tests.as_user('f0000000-0000-0000-0000-000000000002');
select is(tests.visible('sale_seasons'), 0, 'Başka çiftçi sezonu görmez');
select is(tests.visible('sales'), 0, 'Başka çiftçi satışı görmez');
select is(tests.affected($$update public.sales set unit_price = 1$$), 0, 'Başka çiftçi değiştiremez');
select is(tests.affected($$delete from public.sale_seasons$$), 0, 'Başka çiftçi silemez');
select is(tests.try($$insert into public.sales (season_id, sold_on, quantity, unit, unit_price, channel)
  values ('5e000000-0000-0000-0000-000000000001', '2026-12-20', 10, 'kg', 5, 'direct')$$), '23503',
  'Başkasının sezonuna satış yazılamaz');
insert into public.sale_seasons (id, name, ends_on) values
  ('5e000000-0000-0000-0000-000000000002', 'Bana Mercedes aldıran biber', '2027-05-01');
reset role;

-- f1 satışını f2'nin sezonuna taşıyamaz.
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.try($$update public.sales set season_id = '5e000000-0000-0000-0000-000000000002'
  where id = '5a1e0000-0000-0000-0000-000000000001'$$), '23503', 'Satış başkasının sezonuna taşınamaz');
-- Kendi başka sezonuna taşıyabilir.
insert into public.sale_seasons (id, name, ends_on) values
  ('5e000000-0000-0000-0000-000000000003', 'Biricik domatesim 2', '2027-12-31');
select is(tests.affected($$update public.sales set season_id = '5e000000-0000-0000-0000-000000000003'
  where id = '5a1e0000-0000-0000-0000-000000000001'$$), 1, 'Kendi başka kartına taşır');
reset role;

-- Bayi sahibi (f1'in bayisi), çalışan, başka bayi ve sistem yöneticisi göremez.
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(tests.visible('sales') + tests.visible('sale_seasons'), 0, 'Bayi sahibi çiftçinin satışını görmez');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.visible('sales') + tests.visible('sale_seasons'), 0, 'Bayi çalışanı görmez');
reset role;
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(tests.visible('sales') + tests.visible('sale_seasons'), 0, 'Sistem yöneticisi görmez');
reset role;
select tests.as_anon();
select is(tests.try('select count(*) from public.sales'), '42501', 'Giriş yapmamış kişi okuyamaz');
reset role;

-- Sezon silinince satışları da gider; hesap silinince her şey gider.
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.affected($$delete from public.sale_seasons where id = '5e000000-0000-0000-0000-000000000003'$$), 1,
  'Sezonu siler');
select is(tests.visible('sales'), 0, 'Sezonla birlikte satışları gitti');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000002');
select lives_ok('select public.delete_my_account()', 'Çiftçi hesabını siler');
reset role;
select is((select count(*)::int from public.sale_seasons where owner_id = 'f0000000-0000-0000-0000-000000000002'), 0,
  'Hesap silinince sezonlar da silindi');

select * from finish();
rollback;
