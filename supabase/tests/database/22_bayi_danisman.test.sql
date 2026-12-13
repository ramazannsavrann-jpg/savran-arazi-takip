-- Bayi / Danışman: başvuruda tür seçilir; özellikler aynı.
begin;
\ir ../ortak.psql
select * from no_plan();

select is((select kind from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'), 'dealer',
  'Var olan bayiler "bayi" kalır');

-- Bağlı olmayan kullanıcı danışman olarak başvurur
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select lives_ok($$select public.apply_for_dealer_kind('Yeşil Danışmanlık', '0555 111 22 33', 'Antalya', 'Kumluca', 'consultant')$$,
  'Danışman başvurusu yapılır');
reset role;
select results_eq(
  $$select kind, status from public.dealers where name = 'Yeşil Danışmanlık'$$,
  $$values ('consultant'::text, 'pending'::text)$$, 'Tür danışman, onay bekliyor (yönetici onaylar)');

select throws_ok($$update public.dealers set kind = 'ciftci' where name = 'Yeşil Danışmanlık'$$,
  '23514', null, 'Yalnız bayi / danışman');

select * from finish();
rollback;
