-- Aynı işlem numarasıyla ikinci "Kaydet" yeni plan açmaz; numarasız (eski sürüm) kayıt eskisi gibi çalışır.
begin;
\ir ../ortak.psql
select * from no_plan();

select tests.as_user('a0000000-0000-0000-0000-000000000002');
create temp table n on commit drop as
  select (select count(*)::int from public.fertilization_plans) as plans, (select count(*)::int from public.visits) as visits;
create temp table a on commit drop as select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb, 'aaaa0000-0000-4000-8000-000000000001') as j;
create temp table b on commit drop as select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":3,"unit":"kg"}]}]'::jsonb, 'aaaa0000-0000-4000-8000-000000000001') as j;
select is((select j ->> 'plan_id' from b), (select j ->> 'plan_id' from a), 'İkinci kayıt aynı planı döndürür');
select is((select (j ->> 'version_no')::int from b), 1, 'Yeni sürüm açılmaz');
select is((select count(*)::int from public.fertilization_plans), (select plans + 1 from n), 'Tek plan oluşur');
select is((select count(*)::int from public.visits), (select visits + 1 from n), 'Tek ziyaret yazılır');
select results_eq(
  $$select dose_per_decare::int from public.plan_items where version_id = (select (j ->> 'version_id')::uuid from b)$$,
  $$values (3)$$, 'Arada düzeltilen miktar kaybolmaz: son yazılan geçerli');

select isnt((select (public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb, 'aaaa0000-0000-4000-8000-000000000002')) ->> 'plan_id'), (select j ->> 'plan_id' from a), 'Farklı numara: ayrı plan');
select isnt((select (public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb)) ->> 'plan_id'), (select (public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb)) ->> 'plan_id'),
  'Numarasız kayıt (eski sürüm) eskisi gibi çalışır');

-- Kayıtsız çiftçi planı
create temp table g1 on commit drop as select public.save_guest_plan_draft('da000000-0000-0000-0000-00000000000a', null, null, 'Hasan', null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb, 'aaaa0000-0000-4000-8000-000000000003') as j;
create temp table g2 on commit drop as select public.save_guest_plan_draft('da000000-0000-0000-0000-00000000000a', null, null, 'Hasan Usta', null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":4,"unit":"kg"}]}]'::jsonb, 'aaaa0000-0000-4000-8000-000000000003') as j;
select is((select j ->> 'plan_id' from g2), (select j ->> 'plan_id' from g1), 'Kayıtsız: ikinci kayıt aynı planı döndürür');
select is((select guest_name from public.fertilization_plans where id = (select (j ->> 'plan_id')::uuid from g1)),
  'Hasan Usta', 'Kayıtsız: son yazılan isim geçerli');
select isnt((select (public.save_guest_plan_draft('da000000-0000-0000-0000-00000000000a', null, null, 'X', null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":1,"unit":"kg"}]}]'::jsonb)) ->> 'plan_id'), (select j ->> 'plan_id' from g1), 'Kayıtsız: numarasız kayıt çalışır');

-- İptal edilen plan eski ekrandan geri canlanmaz
update public.fertilization_plans set status = 'cancelled' where id = (select (j ->> 'plan_id')::uuid from a);
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb, 'aaaa0000-0000-4000-8000-000000000001')$$, 'P0001', 'plan_cancelled', 'İptal edilen plana yeniden kayıt reddedilir');
reset role;

-- Başka bayi: aynı numara A'nın planına ulaşamaz
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":9,"unit":"kg"}]}]'::jsonb, 'aaaa0000-0000-4000-8000-000000000002')$$, null, null, 'Başka bayi bu numarayla A''nın planına yazamaz');
reset role;

select * from finish();
rollback;
