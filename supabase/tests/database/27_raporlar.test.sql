-- Raporlar (KARARLAR 76): sayımlar, tarih aralığı, iptal edilen planlar, bayi izolasyonu.
begin;
select * from no_plan();
\ir ../ortak.psql
create or replace function tests.r(p_from date, p_to date, p_dealer uuid default 'da000000-0000-0000-0000-00000000000a') returns jsonb
language sql as $$ select public.dealer_report(p_dealer, p_from, p_to) $$;
grant execute on all functions in schema tests to authenticated, anon;

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(jsonb_array_length(tests.r(public.istanbul_today(), public.istanbul_today()) -> 'fields'), 1, 'Çalışan kendi bayisinin arazilerini görür');
select is((select count(*)::int from jsonb_array_elements(tests.r(public.istanbul_today(), public.istanbul_today()) -> 'plans') p where (p ->> 'written')::boolean), 2, 'Bugün yazılan 2 plan');
select is((select count(*)::int from jsonb_array_elements(tests.r(public.istanbul_today(), public.istanbul_today()) -> 'plans') p where jsonb_typeof(p -> 'shared_by') = 'array'), 1, 'Gönderilen 1 plan');
select is(tests.r(public.istanbul_today(), public.istanbul_today()) -> 'plans' -> 0 -> 'products', '["20-20-20"]'::jsonb, 'Gübre adı gelir');
select is(tests.r('2025-01-01', '2025-01-31') -> 'visits', '[]'::jsonb, 'Aralık dışındaki ziyaret gelmez');
select is(tests.r('2025-01-01', '2025-01-31') -> 'fields', '[]'::jsonb, 'O tarihte olmayan arazi "gidilmedi" sayılmaz');
update public.fertilization_plans set status = 'cancelled' where id = '7a000000-0000-0000-0000-00000000000a';
select is((select string_agg((p ->> 'written') || (p ->> 'cancelled') || coalesce(p ->> 'shared_by', '-') || (p -> 'products')::text, '')
  from jsonb_array_elements(tests.r(public.istanbul_today(), public.istanbul_today()) -> 'plans') p where p ->> 'id' = '7a000000-0000-0000-0000-00000000000a'),
  'falsetrue-[]', 'İptal edilen plan yalnız iptal sayısına girer');
select throws_ok($$select tests.r('2026-01-02', '2026-01-01')$$, 'P0001', 'invalid_range', 'Ters aralık');
select throws_ok($$select tests.r('2020-01-01', '2026-01-01')$$, 'P0001', 'invalid_range', 'Çok uzun aralık');
select throws_ok($$select tests.r(public.istanbul_today(), public.istanbul_today(), 'db000000-0000-0000-0000-00000000000b')$$, 'P0001', 'not_allowed', 'Başka bayinin raporu alınamaz');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select throws_ok($$select tests.r(public.istanbul_today(), public.istanbul_today())$$, 'P0001', 'not_allowed', 'Çıkarılan çalışan alamaz');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select throws_ok($$select tests.r(public.istanbul_today(), public.istanbul_today())$$, 'P0001', 'not_allowed', 'Çiftçi alamaz');
reset role;
select * from finish();
rollback;
