-- Kayıtsız çiftçi planı: kaydet, listele, WhatsApp paylaş; uygulamaya gönderilemez, ziyaret yazılmaz, başka bayi göremez.
begin;
\ir ../ortak.psql
select * from no_plan();

select tests.as_user('a0000000-0000-0000-0000-000000000002');
create temp table g on commit drop as
select public.save_guest_plan_draft(
  'da000000-0000-0000-0000-00000000000a', null, null, '  Hasan Usta  ', ' Biber ', null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb
) as j;
grant select on g to authenticated;

select is((select (j ->> 'version_no')::int from g), 1, 'Kayıtsız plan Sürüm 1 ile açılır');
select results_eq(
  $$select farmer_id, field_id, guest_name, crop from public.fertilization_plans
    where id = (select (j ->> 'plan_id')::uuid from g)$$,
  $$values (null::uuid, null::uuid, 'Hasan Usta'::text, 'Biber'::text)$$,
  'Çiftçi/arazi boş; isim ve ürün kırpılarak yazıldı');
select is(
  (select farmer_name from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'hasan')
    where plan_id = (select (j ->> 'plan_id')::uuid from g)),
  'Hasan Usta', 'Listede ve isimle aramada görünür');
select is(
  (select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a')
    where plan_id = (select (j ->> 'plan_id')::uuid from g)), 1, 'Bugünün listesinde görünür');
reset role;
select is((select count(*)::int from public.visits where field_id is null), 0, 'Kayıtsız planda ziyaret yazılmaz');

-- İsimsiz plan da olur
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select lives_ok($$select public.save_guest_plan_draft('da000000-0000-0000-0000-00000000000a', null, null, null, null, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000002","dose":1,"unit":"L"}]}]'::jsonb)$$,
  'İsim ve ürün yazmadan da kaydedilir');

-- Uygulamaya gönderilemez; WhatsApp ile paylaşılır
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'app' from g$$,
  '23514', null, 'Kayıtsız plan uygulamaya gönderilemez');
select lives_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'whatsapp' from g$$,
  'WhatsApp ile paylaşılır');

-- Düzenleme: yeni sürüm, isim değişebilir
select is(
  (public.save_guest_plan_draft('da000000-0000-0000-0000-00000000000a', (select (j ->> 'plan_id')::uuid from g), 1,
    'Hasan Ustaoğlu', 'Biber', 'not',
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":3,"unit":"kg"}]}]'::jsonb) ->> 'version_no')::int,
  2, 'Paylaşılan plan düzenlenince Sürüm 2');
select throws_ok(
  $$select public.save_guest_plan_draft('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a',
    1, 'X', null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":3,"unit":"kg"}]}]'::jsonb)$$,
  'P0001', 'not_found', 'Kayıtlı çiftçinin planı kayıtsız yoluyla değiştirilemez');
reset role;

-- Başka bayi göremez, yazamaz
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.fertilization_plans where farmer_id is null), 0, 'Başka bayi kayıtsız planı göremez');
select throws_ok(
  $$select public.save_guest_plan_draft('da000000-0000-0000-0000-00000000000a', null, null, 'X', null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":3,"unit":"kg"}]}]'::jsonb)$$,
  '42501', null, 'Başka bayinin adına kayıtsız plan açılamaz');
reset role;

-- Çiftçi göremez
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.fertilization_plans where farmer_id is null), 0, 'Çiftçi kayıtsız planları görmez');
reset role;

select throws_ok(
  $$insert into public.fertilization_plans (dealer_id, farmer_id, field_id, guest_name)
    values ('da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', 'X')$$,
  '23514', null, 'Kayıtlı çiftçi planında misafir adı olamaz');

select * from finish();
rollback;
