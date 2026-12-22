-- Planlar listesinde tarih aralığı (2026-12-22): iki uç dahil, dışarısı hariç, başka bayi göremez.
begin;
\ir ../ortak.psql
select * from no_plan();

-- Sınırlar İstanbul gününe göre: ilk günün 00:00'ı ve son günün 23:59'u içeride, bir dakika dışı dışarıda.
create temp table ornek(n int, t timestamptz);
insert into ornek values (1, '2025-03-09 23:59+03'), (2, '2025-03-10 00:00+03'), (3, '2025-03-11 12:00+03'),
  (4, '2025-03-12 23:59+03'), (5, '2025-03-13 00:00+03');
insert into public.fertilization_plans (id, dealer_id, guest_name, created_by)
select ('9c000000-0000-0000-0000-00000000000' || n)::uuid, 'da000000-0000-0000-0000-00000000000a', 'Aralık ' || n,
  'a0000000-0000-0000-0000-000000000001' from ornek;
insert into public.plan_versions (plan_id, dealer_id, version_no, created_by, created_at)
select ('9c000000-0000-0000-0000-00000000000' || n)::uuid, 'da000000-0000-0000-0000-00000000000a', 1,
  'a0000000-0000-0000-0000-000000000001', t from ornek;

create function pg_temp.adlar(d date, d2 date) returns text language sql as $$
  select string_agg(right(farmer_name, 1), '' order by farmer_name)
  from public.list_plans('da000000-0000-0000-0000-00000000000a', d, p_day_to => d2)
$$;
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(pg_temp.adlar('2025-03-10', '2025-03-12'), '234', 'Aralığın ilk ve son günü dahil, dışı hariç');
select is(pg_temp.adlar('2025-03-12', '2025-03-10'), '234', 'Günler ters verilirse de aynı aralık');
select is(pg_temp.adlar('2025-03-11', '2025-03-11'), '3', 'İki uç aynıysa tek gün');
select is(pg_temp.adlar('2025-03-10', null), '2', 'Son gün verilmezse eskisi gibi tek gün');
select is((select count(*)::int from public.list_plans('db000000-0000-0000-0000-00000000000b', '2025-01-01', p_day_to => '2030-01-01')), 0,
  'A sahibi geniş aralıkla da B bayisinin planlarını göremez');
reset role;
select ok(not has_function_privilege('anon', 'public.list_plans(uuid,date,text,boolean,boolean,integer,uuid,date)', 'execute'),
  'Girişsiz kullanıcı listeyi çağıramaz');

select * from finish();
rollback;
