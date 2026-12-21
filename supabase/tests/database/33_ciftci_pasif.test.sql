-- Çiftçiyi pasife al / aktif yap (ISTEKLER 31, KARARLAR 94).
begin;
\ir ../ortak.psql
select * from no_plan();

create or replace function tests.try(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql; return 'ok';
exception when others then return sqlerrm;
end;
$$;
grant execute on all functions in schema tests to authenticated, anon;

create temp table once as select 0 as f1_plans;
grant all on once to authenticated;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
update once set f1_plans = tests.visible('fertilization_plans');
reset role;

-- Başka bayi pasife alamaz.
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is(tests.affected($$update public.farmers set inactive_at = now() where id = 'fa000000-0000-0000-0000-00000000000a'$$), 0,
  'Başka bayi pasife alamaz');
reset role;

-- Bayi çalışanı pasife alır; zamanı sunucu yazar (istemcinin yazdığı eski tarih değil).
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.affected($$update public.farmers set inactive_at = '2000-01-01' where id = 'fa000000-0000-0000-0000-00000000000a'$$), 1,
  'Çalışan pasife alır');
select ok((select inactive_at > now() - interval '1 minute' from public.farmers where id = 'fa000000-0000-0000-0000-00000000000a'),
  'Pasife alma zamanı sunucudan');
select is((select count(*)::int from public.list_field_visits('da000000-0000-0000-0000-00000000000a') where farmer_id = 'fa000000-0000-0000-0000-00000000000a'), 0,
  'Pasif çiftçinin arazileri Ziyaret / haritada yok');
select ok((select count(*) from public.list_field_visits('da000000-0000-0000-0000-00000000000a', 'all', null, 'fa000000-0000-0000-0000-00000000000a')) > 0,
  'Çiftçi detayında arazileri görünür');
select is(tests.try($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$), 'farmer_inactive',
  'Pasif çiftçiye yeni plan yazılamaz');
select ok((select count(*) from public.fertilization_plans where farmer_id = 'fa000000-0000-0000-0000-00000000000a') > 0,
  'Eski planlar silinmedi');
reset role;

select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.visible('fertilization_plans'), (select f1_plans from once), 'Bağlı çiftçi eski planlarını görmeye devam eder');
reset role;

-- Aktif yap: liste ve plan yazma geri gelir.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.affected($$update public.farmers set inactive_at = null where id = 'fa000000-0000-0000-0000-00000000000a'$$), 1,
  'Aktif yapılır');
select ok((select count(*) from public.list_field_visits('da000000-0000-0000-0000-00000000000a') where farmer_id = 'fa000000-0000-0000-0000-00000000000a') > 0,
  'Aktif çiftçinin arazileri listede');
select is(tests.try($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$), 'ok',
  'Aktif çiftçiye plan yazılır');
reset role;

select * from finish();
rollback;
