-- Kişisel sık kullanılanlar hız düzeltmesi (2026-12-18): bayi koşulları eklendi, davranış aynı.
-- Asıl davranış 24_kisisel_sik_kullanilanlar testinde; burada yetki sınırı ve fonksiyon tanımı.
begin;
\ir ../ortak.psql
select * from no_plan();

select ok(
  (select prosrc from pg_proc where oid = 'public.my_frequent_products(uuid)'::regprocedure)
    ~ 'v\.dealer_id = p_dealer_id' and
  (select prosrc from pg_proc where oid = 'public.my_frequent_products(uuid)'::regprocedure)
    ~ 'fp\.dealer_id = p_dealer_id',
  'my_frequent_products sürüm ve plan birleştirmesinde bayi koşulu kullanır');

select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.my_frequent_products('db000000-0000-0000-0000-00000000000b')), 0,
  'A sahibi B bayisinin kimliğiyle sık kullanılan alamaz');
reset role;

select * from finish();
rollback;
