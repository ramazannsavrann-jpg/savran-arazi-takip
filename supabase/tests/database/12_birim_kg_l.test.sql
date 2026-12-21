-- Dekar başına birim kg, L ve g (KARARLAR 36; gram 2026-12-20'de geri geldi, KARARLAR 92). ml yok.
begin;
\ir ../ortak.psql
select * from no_plan();

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select lives_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"},
                {"product_id":"9c000000-0000-0000-0000-000000000002","dose":0.5,"unit":"L"}]}]')$$,
  'kg ve L kabul edilir');
select lives_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":500,"unit":"g"}]}]')$$,
  'g kabul edilir (ISTEKLER 29)');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":500,"unit":"gr"}]}]')$$,
  'P0001', 'invalid_item', 'Bilinmeyen birim kabul edilmez');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":250,"unit":"ml"}]}]')$$,
  'P0001', 'invalid_item', 'ml kabul edilmez');
reset role;

select throws_ok(
  $$insert into public.plan_items (dealer_id, version_id, stage_id, position, product_id, product_name, dose_per_decare, unit)
    select i.dealer_id, i.version_id, i.stage_id, 99, i.product_id, '-', 1, 'ml'
    from public.plan_items i join public.plan_versions v on v.id = i.version_id
    where v.locked_at is null limit 1$$,
  '23514', null, 'Veritabanı da ml kalemi kabul etmez');
select throws_ok(
  $$update public.products set default_unit = 'g' where id = '9c000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'Katalogdaki ürün birimi yalnız kg / L (planda kullanılmaz)');

select * from finish();
rollback;
